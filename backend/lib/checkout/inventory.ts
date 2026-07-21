import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { OrderModel, ProductModel, type OrderItem } from "@backend/models";

/**
 * Inventory reservation (CLAUDE.md §8): stock is RESERVED when an order is
 * created (blocking overselling during the payment window) and DECREMENTED
 * only on confirmed payment. Failed/expired payments release the reservation.
 *
 * Concurrency: reservations use atomic $inc followed by an overflow check —
 * two racing checkouts both increment, and any increment that pushed
 * reserved beyond on-hand rolls itself back and fails. No transactions
 * needed (works on standalone MongoDB, incl. the dev fallback).
 */

export class InventoryError extends Error {
  constructor(public sku: string) {
    super(`Not enough stock for ${sku}`);
  }
}

type Line = Pick<OrderItem, "product" | "variantSku" | "quantity">;

async function reserveOne(line: Line): Promise<boolean> {
  const result = await ProductModel.updateOne(
    { _id: line.product, "variants.sku": line.variantSku },
    { $inc: { "variants.$.stockReserved": line.quantity } },
  );
  if (result.matchedCount === 0) return false;

  // Overflow check: if this reservation pushed reserved past on-hand, undo it.
  const product = await ProductModel.findById(line.product).select("variants").lean();
  const variant = product?.variants.find((v) => v.sku === line.variantSku);
  if (!variant || variant.stockReserved > variant.stockOnHand) {
    await ProductModel.updateOne(
      { _id: line.product, "variants.sku": line.variantSku },
      { $inc: { "variants.$.stockReserved": -line.quantity } },
    );
    return false;
  }
  return true;
}

/** Reserves all lines or none (rolls back partial reservations). */
export async function reserveInventory(lines: Line[]): Promise<void> {
  await connectDb();
  const reserved: Line[] = [];
  for (const line of lines) {
    const ok = await reserveOne(line);
    if (!ok) {
      await releaseInventory(reserved);
      throw new InventoryError(line.variantSku);
    }
    reserved.push(line);
  }
}

/** Releases reservations (payment failed / cancelled / expired). */
export async function releaseInventory(lines: Line[]): Promise<void> {
  await connectDb();
  for (const line of lines) {
    await ProductModel.updateOne(
      { _id: line.product, "variants.sku": line.variantSku },
      { $inc: { "variants.$.stockReserved": -line.quantity } },
    );
  }
}

/** Converts reservations into real decrements on confirmed payment. */
export async function commitInventory(lines: Line[]): Promise<void> {
  await connectDb();
  for (const line of lines) {
    await ProductModel.updateOne(
      { _id: line.product, "variants.sku": line.variantSku },
      {
        $inc: {
          "variants.$.stockOnHand": -line.quantity,
          "variants.$.stockReserved": -line.quantity,
          soldCount: line.quantity,
        },
      },
    );
  }
}

/** Returns committed stock after a cancellation/refund of a settled order. */
export async function restockInventory(lines: Line[]): Promise<void> {
  await connectDb();
  for (const line of lines) {
    await ProductModel.updateOne(
      { _id: line.product, "variants.sku": line.variantSku },
      {
        $inc: {
          "variants.$.stockOnHand": line.quantity,
          soldCount: -line.quantity,
        },
      },
    );
  }
}

const PAYMENT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

/**
 * Lazy sweeper: cancels pending-payment orders older than the payment window
 * and releases their stock. Invoked opportunistically at checkout time — no
 * cron dependency (documented in DECISIONS.md).
 */
export async function sweepExpiredReservations(): Promise<number> {
  await connectDb();
  const cutoff = new Date(Date.now() - PAYMENT_WINDOW_MS);
  // Includes COD: a COD order confirms in the same request, so one still
  // pending after the window means a mid-flow crash — cancel and release.
  const stale = await OrderModel.find({
    status: "pending",
    createdAt: { $lt: cutoff },
  });

  for (const order of stale) {
    await releaseInventory(order.items);
    order.status = "cancelled";
    order.statusHistory.push({
      status: "cancelled",
      note: "Payment window expired — reservation released",
      at: new Date(),
    });
    await order.save();
    logger.info({ orderNumber: order.orderNumber }, "expired pending order cancelled");
  }
  return stale.length;
}
