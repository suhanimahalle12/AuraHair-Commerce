import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { resolveCartIdentity } from "@/lib/cartIdentity";
import { addToCart, CartError, removeCartItem, updateCartItem } from "@/lib/cartService";

export const dynamic = "force-dynamic";

const addSchema = z.object({
  slug: z.string().min(1),
  sku: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
});

const updateSchema = z.object({
  sku: z.string().min(1),
  quantity: z.number().int().min(0).max(10),
});

function cartErrorResponse(err: unknown) {
  if (err instanceof CartError) {
    const status = err.code === "out_of_stock" ? 409 : 404;
    return jsonError(status, err.code, err.message);
  }
  return null;
}

export const POST = withErrorHandling("cart/add", async (request: Request) => {
  const { data, response } = await parseBody(request, addSchema);
  if (response) return response;

  const identity = await resolveCartIdentity({ createGuest: true });
  try {
    return NextResponse.json(await addToCart(identity, data.slug, data.sku, data.quantity), {
      status: 201,
    });
  } catch (err) {
    return cartErrorResponse(err) ?? Promise.reject(err);
  }
});

export const PATCH = withErrorHandling("cart/update", async (request: Request) => {
  const { data, response } = await parseBody(request, updateSchema);
  if (response) return response;

  const identity = await resolveCartIdentity({ createGuest: false });
  if (!identity.userId && !identity.sessionId) {
    return jsonError(404, "cart_not_found", "Your cart is empty");
  }
  return NextResponse.json(await updateCartItem(identity, data.sku, data.quantity));
});

export const DELETE = withErrorHandling("cart/remove", async (request: Request) => {
  const sku = new URL(request.url).searchParams.get("sku");
  if (!sku) return jsonError(400, "validation_error", "sku query parameter is required");

  const identity = await resolveCartIdentity({ createGuest: false });
  if (!identity.userId && !identity.sessionId) {
    return jsonError(404, "cart_not_found", "Your cart is empty");
  }
  return NextResponse.json(await removeCartItem(identity, sku));
});
