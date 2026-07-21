import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { addPaise, multiplyPaise } from "@/lib/money";
import { CartModel, ProductModel, SettingsModel } from "@backend/models";

/**
 * Cart domain service (CLAUDE.md §3.10). One cart per identity:
 * logged-in users key by userId, guests by an httpOnly session cookie id.
 * Guest carts expire after 30 days (TTL index); a guest cart is merged into
 * the user cart on first authenticated cart access after login.
 */

export const GUEST_CART_COOKIE = "ojas_cart_session";
const GUEST_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface CartIdentity {
  userId?: string;
  sessionId?: string;
}

export interface CartViewItem {
  productId: string;
  slug: string;
  name: string;
  format: string;
  image: string | null;
  imageAlt: string;
  variantSku: string;
  variantLabel: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  /** Sellable stock right now — quantity is clamped to this. */
  availableStock: number;
}

export interface CartView {
  items: CartViewItem[];
  itemCount: number;
  subtotalPaise: number;
  freeShippingThresholdPaise: number;
  /** 0 when free shipping is reached or the feature is disabled. */
  remainingForFreeShippingPaise: number;
}

class CartError extends Error {
  constructor(
    public code: "product_not_found" | "variant_not_found" | "out_of_stock",
    message: string,
  ) {
    super(message);
  }
}
export { CartError };

function identityFilter(identity: CartIdentity) {
  if (identity.userId) return { user: new Types.ObjectId(identity.userId) };
  if (identity.sessionId) return { sessionId: identity.sessionId };
  throw new Error("Cart identity requires a userId or sessionId");
}

async function findCart(identity: CartIdentity) {
  await connectDb();
  return CartModel.findOne(identityFilter(identity));
}

/** Sellable units for a variant (on hand minus checkout reservations). */
function sellable(variant: { stockOnHand: number; stockReserved: number }): number {
  return Math.max(0, variant.stockOnHand - variant.stockReserved);
}

export async function addToCart(
  identity: CartIdentity,
  slug: string,
  variantSku: string,
  quantity: number,
): Promise<CartView> {
  await connectDb();
  const product = await ProductModel.findOne({ slug, status: "active", deletedAt: null });
  if (!product) throw new CartError("product_not_found", "This product is no longer available");

  const sku = variantSku.toUpperCase();
  const variant = product.variants.find((v) => v.sku === sku);
  if (!variant) throw new CartError("variant_not_found", "That size is no longer available");

  let cart = await findCart(identity);
  if (!cart) {
    cart = new CartModel({
      ...(identity.userId ? { user: new Types.ObjectId(identity.userId) } : {}),
      ...(identity.userId ? {} : { sessionId: identity.sessionId }),
      items: [],
    });
  }

  const existing = cart.items.find((i) => i.variantSku === sku);
  const requested = (existing?.quantity ?? 0) + quantity;
  const available = sellable(variant);
  if (available === 0) throw new CartError("out_of_stock", "This size is currently sold out");
  const finalQty = Math.min(requested, available);

  if (existing) {
    existing.quantity = finalQty;
    existing.unitPricePaise = variant.pricePaise;
  } else {
    cart.items.push({
      product: product._id,
      variantSku: sku,
      quantity: finalQty,
      unitPricePaise: variant.pricePaise,
      addedAt: new Date(),
    });
  }

  if (!identity.userId) cart.expiresAt = new Date(Date.now() + GUEST_CART_TTL_MS);
  await cart.save();
  return getCartView(identity);
}

export async function updateCartItem(
  identity: CartIdentity,
  variantSku: string,
  quantity: number,
): Promise<CartView> {
  const cart = await findCart(identity);
  if (!cart) return getCartView(identity);

  const sku = variantSku.toUpperCase();
  if (quantity <= 0) {
    cart.items = cart.items.filter((i) => i.variantSku !== sku);
  } else {
    const item = cart.items.find((i) => i.variantSku === sku);
    if (item) {
      const product = await ProductModel.findById(item.product);
      const variant = product?.variants.find((v) => v.sku === sku);
      item.quantity = variant ? Math.min(quantity, Math.max(1, sellable(variant))) : quantity;
    }
  }
  await cart.save();
  return getCartView(identity);
}

export async function removeCartItem(identity: CartIdentity, variantSku: string): Promise<CartView> {
  return updateCartItem(identity, variantSku, 0);
}

/** Called on first authenticated cart access after login. */
export async function mergeGuestCartIntoUser(userId: string, sessionId: string): Promise<void> {
  await connectDb();
  const guestCart = await CartModel.findOne({ sessionId });
  if (!guestCart || guestCart.items.length === 0) {
    if (guestCart) await guestCart.deleteOne();
    return;
  }

  const userObjectId = new Types.ObjectId(userId);
  let userCart = await CartModel.findOne({ user: userObjectId });
  if (!userCart) userCart = new CartModel({ user: userObjectId, items: [] });

  for (const guestItem of guestCart.items) {
    const existing = userCart.items.find((i) => i.variantSku === guestItem.variantSku);
    if (existing) existing.quantity += guestItem.quantity;
    else userCart.items.push(guestItem);
  }
  await userCart.save();
  await guestCart.deleteOne();
}

const EMPTY_VIEW = (thresholdPaise: number): CartView => ({
  items: [],
  itemCount: 0,
  subtotalPaise: 0,
  freeShippingThresholdPaise: thresholdPaise,
  remainingForFreeShippingPaise: thresholdPaise,
});

/** Empty view for visitors with no cart identity yet (no cookie, not logged in). */
export async function getEmptyCartView(): Promise<CartView> {
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" })
    .select("freeShippingThresholdPaise")
    .lean();
  return EMPTY_VIEW(settings?.freeShippingThresholdPaise ?? 0);
}

/**
 * Resolves the stored cart against live product data: refreshes prices,
 * clamps quantities to sellable stock, and silently drops lines whose
 * product/variant has been archived — the cart never lies about buyability.
 */
export async function getCartView(identity: CartIdentity): Promise<CartView> {
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).select("freeShippingThresholdPaise").lean();
  const threshold = settings?.freeShippingThresholdPaise ?? 0;

  const cart = await findCart(identity);
  if (!cart || cart.items.length === 0) return EMPTY_VIEW(threshold);

  const products = await ProductModel.find({
    _id: { $in: cart.items.map((i) => i.product) },
    status: "active",
    deletedAt: null,
  }).lean();
  const productById = new Map(products.map((p) => [String(p._id), p]));

  const items: CartViewItem[] = [];
  let dirty = false;

  for (const item of cart.items) {
    const product = productById.get(String(item.product));
    const variant = product?.variants.find((v) => v.sku === item.variantSku);
    if (!product || !variant) {
      dirty = true;
      continue;
    }
    const available = sellable(variant);
    const quantity = Math.min(item.quantity, Math.max(available, 0));
    if (quantity === 0) {
      dirty = true;
      continue;
    }
    if (quantity !== item.quantity || item.unitPricePaise !== variant.pricePaise) dirty = true;

    const image = product.images[0] ?? null;
    items.push({
      productId: String(product._id),
      slug: product.slug,
      name: product.name,
      format: product.format,
      image: image?.url ?? null,
      imageAlt: image?.alt ?? product.name,
      variantSku: variant.sku,
      variantLabel: variant.label,
      quantity,
      unitPricePaise: variant.pricePaise,
      lineTotalPaise: multiplyPaise(variant.pricePaise, quantity),
      availableStock: available,
    });
  }

  if (dirty) {
    cart.items = items.map((i) => ({
      product: new Types.ObjectId(i.productId),
      variantSku: i.variantSku,
      quantity: i.quantity,
      unitPricePaise: i.unitPricePaise,
      addedAt: new Date(),
    }));
    await cart.save();
  }

  const subtotalPaise = addPaise(...items.map((i) => i.lineTotalPaise));
  return {
    items,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    subtotalPaise,
    freeShippingThresholdPaise: threshold,
    remainingForFreeShippingPaise: threshold > 0 ? Math.max(0, threshold - subtotalPaise) : 0,
  };
}
