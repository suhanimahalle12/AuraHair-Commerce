import { z } from "zod";
import { emailSchema } from "@/lib/validation/auth";

/** Checkout validation — shared by the checkout form and the order API. */

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Tell us who receives it").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  line1: z.string().trim().min(3, "Add the street address").max(120),
  line2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Add the city").max(60),
  state: z.string().trim().min(2, "Add the state").max(60),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  country: z.literal("IN").default("IN"),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const quoteRequestSchema = z.object({
  couponCode: z.string().trim().max(40).optional().or(z.literal("")),
  state: z.string().trim().max(60).optional(),
  email: emailSchema.optional(),
});

export const placeOrderSchema = z.object({
  email: emailSchema,
  shippingAddress: addressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: addressSchema.optional(),
  shippingMethodId: z.string().min(1, "Choose a shipping method"),
  paymentMethod: z.enum(["razorpay", "stripe", "cod"]),
  couponCode: z.string().trim().max(40).optional().or(z.literal("")),
  giftCardCode: z.string().trim().max(40).optional().or(z.literal("")),
});
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const razorpayConfirmSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});
