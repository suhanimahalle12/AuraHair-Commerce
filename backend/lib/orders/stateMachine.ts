import type { OrderStatus } from "@backend/models/Order";

/**
 * Order state machine (CLAUDE.md Phase 3). The service layer must route every
 * status change through assertTransition/applyTransition — never set
 * order.status directly.
 */

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["paid", "payment_failed", "processing", "cancelled"], // processing = COD confirm
  payment_failed: ["paid", "cancelled"], // retried payment can still succeed
  paid: ["processing", "cancelled", "refunded"],
  processing: ["shipped", "cancelled", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export class IllegalTransitionError extends Error {
  constructor(
    public from: OrderStatus,
    public to: OrderStatus,
  ) {
    super(`Illegal order transition ${from} → ${to}`);
  }
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) throw new IllegalTransitionError(from, to);
}

interface TransitionableOrder {
  status: OrderStatus;
  statusHistory: { status: OrderStatus; note?: string; at: Date; by?: unknown }[];
}

/** Mutates the order document (caller saves). */
export function applyTransition(
  order: TransitionableOrder,
  to: OrderStatus,
  note?: string,
  by?: unknown,
): void {
  assertTransition(order.status, to);
  order.status = to;
  order.statusHistory.push({ status: to, ...(note ? { note } : {}), at: new Date(), ...(by ? { by } : {}) });
}
