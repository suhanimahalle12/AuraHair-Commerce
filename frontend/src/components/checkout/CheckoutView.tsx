"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { TextField, FormAlert, SubmitButton } from "@/components/auth/FormControls";
import { formatPaise } from "@/lib/money";
import { placeOrderSchema, type AddressInput } from "@/lib/validation/checkout";
import type { CartView } from "@/lib/cartService";
import type { Quote } from "@/lib/checkout/pricing";
import type { ApiErrorBody } from "@/lib/api";

interface QuoteResponse {
  cart: CartView;
  quote: Quote;
  payment: {
    gateway: "razorpay" | "stripe" | null;
    razorpayKeyId?: string;
    codEnabled: boolean;
  };
}

interface PlaceOrderResponse {
  method: "cod" | "razorpay" | "stripe";
  orderNumber: string;
  redirect: string;
  razorpay?: {
    keyId: string;
    orderId: string;
    amountPaise: number;
    name: string;
    description: string;
    prefillEmail: string;
    prefillContact?: string;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const EMPTY_ADDRESS: AddressInput = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "IN",
};

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutView({
  prefill,
}: {
  prefill: { email: string; address: Partial<AddressInput> } | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { cart, refresh } = useCart();

  const [email, setEmail] = useState(prefill?.email ?? "");
  const [address, setAddress] = useState<AddressInput>({ ...EMPTY_ADDRESS, ...prefill?.address });
  const [shippingMethodId, setShippingMethodId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "stripe" | "cod" | "">("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  
  // Gift Card State
  const [giftCardInput, setGiftCardInput] = useState("");
  const [appliedGiftCard, setAppliedGiftCard] = useState<{
    code: string;
    remainingBalancePaise: number;
  } | null>(null);
  const [validatingGiftCard, setValidatingGiftCard] = useState(false);
  const [giftCardError, setGiftCardError] = useState<string | null>(null);

  const [data, setData] = useState<QuoteResponse | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  async function redeemGiftCard() {
    setGiftCardError(null);
    const code = giftCardInput.trim();
    if (!code) {
      setGiftCardError("Please enter a gift card code.");
      return;
    }

    setValidatingGiftCard(true);
    try {
      const res = await fetch("/api/checkout/gift-card/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const body = await res.json();
      setValidatingGiftCard(false);

      if (!res.ok || !body.valid) {
        setGiftCardError(body.error?.message || "Invalid Gift Card.");
        return;
      }

      setAppliedGiftCard({
        code: body.code,
        remainingBalancePaise: body.remainingBalancePaise,
      });
      toast(`Gift Card ${body.code} redeemed successfully!`);
    } catch {
      setValidatingGiftCard(false);
      setGiftCardError("We couldn't validate your Gift Card. Please try again.");
    }
  }

  function removeGiftCard() {
    setAppliedGiftCard(null);
    setGiftCardInput("");
    setGiftCardError(null);
    toast("Gift Card removed.");
  }

  const fetchQuote = useCallback(
    async (coupon: string) => {
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ couponCode: coupon, email: email || undefined }),
        });
        if (res.ok) {
          const body = (await res.json()) as QuoteResponse;
          setData(body);
          if (body.quote.coupon && !body.quote.coupon.valid) {
            toast(body.quote.coupon.reason ?? "That code can't be applied.", "error");
            setAppliedCoupon("");
          }
        }
      } catch {
        toast("We couldn't refresh your totals. Please retry.", "error");
      }
    },
    [email, toast],
  );

  useEffect(() => {
    void fetchQuote(appliedCoupon);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial + coupon-change fetch only
  }, [appliedCoupon]);

  // Sensible defaults once the quote arrives.
  useEffect(() => {
    if (!data) return;
    if (!shippingMethodId && data.quote.shippingOptions[0]) {
      setShippingMethodId(data.quote.shippingOptions[0].id);
    }
    if (!paymentMethod) {
      if (data.payment.gateway) setPaymentMethod(data.payment.gateway);
      else if (data.payment.codEnabled) setPaymentMethod("cod");
    }
  }, [data, shippingMethodId, paymentMethod]);

  if (cart && cart.items.length === 0 && !placing) {
    return (
      <div className="flex flex-col items-center gap-6 py-32 text-center">
        <h1 className="font-display text-[clamp(32px,4.5vw,52px)] font-400 italic leading-tight text-oj-forest">Nothing to check out yet.</h1>
        <Link
          href="/shop"
          className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
        >
          Explore the shop
        </Link>
      </div>
    );
  }

  const selectedShipping = data?.quote.shippingOptions.find((o) => o.id === shippingMethodId);
  const shippingPaise = selectedShipping?.ratePaise ?? 0;
  const discount = data?.quote.discountPaise ?? 0;
  const subtotal = data?.cart.subtotalPaise ?? cart?.subtotalPaise ?? 0;
  const preGiftCardTotal = Math.max(0, subtotal - discount + shippingPaise);
  const giftCardDeduction = Math.min(appliedGiftCard?.remainingBalancePaise ?? 0, preGiftCardTotal);
  const totalPaise = Math.max(0, preGiftCardTotal - giftCardDeduction);

  function setAddressField(key: keyof AddressInput) {
    return (value: string) => setAddress((a) => ({ ...a, [key]: value }));
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = placeOrderSchema.safeParse({
      email,
      shippingAddress: address,
      billingSameAsShipping: true,
      shippingMethodId,
      paymentMethod,
      couponCode: appliedCoupon,
      giftCardCode: appliedGiftCard?.code ?? "",
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[issue.path.length - 1]?.toString() ?? "_";
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      setFormError("Please correct the highlighted fields.");
      return;
    }

    setPlacing(true);
    try {
      const res = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const body = (await res.json()) as ApiErrorBody;
        setFormError(body.error.message);
        if (body.error.code === "out_of_stock") await refresh();
        setPlacing(false);
        return;
      }

      const result = (await res.json()) as PlaceOrderResponse;

      if (result.method === "cod") {
        await refresh();
        router.push(result.redirect);
        return;
      }

      if (result.method === "stripe") {
        window.location.href = result.redirect;
        return;
      }

      // Razorpay modal flow
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay || !result.razorpay) {
        setFormError("We couldn't open the payment window. Your order is saved — you can retry from Track Order.");
        setPlacing(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: result.razorpay.keyId,
        order_id: result.razorpay.orderId,
        amount: result.razorpay.amountPaise,
        currency: "INR",
        name: result.razorpay.name,
        description: result.razorpay.description,
        prefill: { email: result.razorpay.prefillEmail, contact: result.razorpay.prefillContact },
        theme: { color: "#1F3B2E" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const confirm = await fetch(`/api/checkout/orders/${result.orderNumber}/confirm`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const body = (await confirm.json()) as { redirect?: string; error?: { message: string } };
            if (confirm.ok && body.redirect) {
              await refresh();
              router.push(body.redirect);
            } else {
              setFormError(body.error?.message ?? "Payment verification failed.");
              setPlacing(false);
            }
          } catch {
            setFormError("Payment verification failed. If you were charged, contact care@ojas.in.");
            setPlacing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setFormError("Payment was not completed. Your order is held for 60 minutes.");
            setPlacing(false);
          },
        },
      });
      rzp.open();
    } catch {
      setFormError("We couldn't place the order just now. Please try again.");
      setPlacing(false);
    }
  }

  const sectionTitle = "border-b border-oj-taupe/40 pb-4 font-display text-[26px] font-400 leading-none text-oj-forest";

  return (
    <form onSubmit={placeOrder} noValidate className="grid grid-cols-1 gap-14 lg:grid-cols-5 lg:gap-16">
      <div className="flex flex-col gap-14 lg:col-span-3">
        {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}

        <section aria-labelledby="contact-heading" className="flex flex-col gap-6">
          <h2 id="contact-heading" className={sectionTitle}>1 · Contact</h2>
          <TextField label="Email" name="email" type="email" value={email} onChange={setEmail} error={fieldErrors.email} autoComplete="email" />
        </section>

        <section aria-labelledby="address-heading" className="flex flex-col gap-6">
          <h2 id="address-heading" className={sectionTitle}>2 · Delivery address</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Full name" name="fullName" value={address.fullName} onChange={setAddressField("fullName")} error={fieldErrors.fullName} autoComplete="name" />
            <TextField label="Mobile" name="phone" value={address.phone} onChange={setAddressField("phone")} error={fieldErrors.phone} autoComplete="tel" placeholder="10-digit mobile" />
          </div>
          <TextField label="Address line 1" name="line1" value={address.line1} onChange={setAddressField("line1")} error={fieldErrors.line1} autoComplete="address-line1" />
          <TextField label="Address line 2 (optional)" name="line2" value={address.line2 ?? ""} onChange={setAddressField("line2")} error={fieldErrors.line2} autoComplete="address-line2" />
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="City" name="city" value={address.city} onChange={setAddressField("city")} error={fieldErrors.city} autoComplete="address-level2" />
            <TextField label="State" name="state" value={address.state} onChange={setAddressField("state")} error={fieldErrors.state} autoComplete="address-level1" />
            <TextField label="PIN code" name="postalCode" value={address.postalCode} onChange={setAddressField("postalCode")} error={fieldErrors.postalCode} autoComplete="postal-code" />
          </div>
        </section>

        <section aria-labelledby="shipping-heading" className="flex flex-col gap-6">
          <h2 id="shipping-heading" className={sectionTitle}>3 · Shipping</h2>
          {fieldErrors.shippingMethodId ? (
            <p className="font-body text-xs text-red-800">{fieldErrors.shippingMethodId}</p>
          ) : null}
          <div className="flex flex-col gap-3">
            {(data?.quote.shippingOptions ?? []).map((option) => (
              <label
                key={option.id}
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-[2px] border px-6 py-5 transition-all duration-300 ${
                  shippingMethodId === option.id ? "border-oj-forest bg-oj-pearl shadow-[0_10px_30px_-22px_rgba(48,40,32,0.45)]" : "border-oj-taupe/50 bg-white hover:border-oj-taupe"
                }`}
              >
                <span className="flex items-center gap-4">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethodId === option.id}
                    onChange={() => setShippingMethodId(option.id)}
                    className="h-4 w-4 accent-oj-forest"
                  />
                  <span className="font-body text-sm text-oj-ink">
                    <span className="font-600 text-oj-forest">{option.name}</span>
                    {option.etaDaysMin !== null ? (
                      <span className="text-oj-muted"> · {option.etaDaysMin}–{option.etaDaysMax} days</span>
                    ) : null}
                    <br />
                    <span className="mt-0.5 block text-xs font-300 text-oj-muted">{option.description}</span>
                  </span>
                </span>
                <span className="shrink-0 font-body text-sm font-500 text-oj-forest">
                  {option.ratePaise === 0 ? "Complimentary" : formatPaise(option.ratePaise)}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section aria-labelledby="payment-heading" className="flex flex-col gap-6">
          <h2 id="payment-heading" className={sectionTitle}>4 · Payment</h2>
          <div className="flex flex-col gap-3">
            {data?.payment.gateway === "razorpay" ? (
              <label className={`flex cursor-pointer items-center gap-4 rounded-[2px] border px-6 py-5 transition-all duration-300 ${paymentMethod === "razorpay" ? "border-oj-forest bg-oj-pearl shadow-[0_10px_30px_-22px_rgba(48,40,32,0.45)]" : "border-oj-taupe/50 bg-white hover:border-oj-taupe"}`}>
                <input type="radio" name="payment" checked={paymentMethod === "razorpay"} onChange={() => setPaymentMethod("razorpay")} className="accent-oj-forest" />
                <span className="font-body text-sm text-oj-ink">
                  <span className="font-600 text-oj-forest">Pay now</span>
                  <span className="text-oj-muted"> · UPI, cards, netbanking via Razorpay</span>
                </span>
              </label>
            ) : null}
            {data?.payment.gateway === "stripe" ? (
              <label className={`flex cursor-pointer items-center gap-4 rounded-[2px] border px-6 py-5 transition-all duration-300 ${paymentMethod === "stripe" ? "border-oj-forest bg-oj-pearl shadow-[0_10px_30px_-22px_rgba(48,40,32,0.45)]" : "border-oj-taupe/50 bg-white hover:border-oj-taupe"}`}>
                <input type="radio" name="payment" checked={paymentMethod === "stripe"} onChange={() => setPaymentMethod("stripe")} className="accent-oj-forest" />
                <span className="font-body text-sm text-oj-ink">
                  <span className="font-600 text-oj-forest">Pay now</span>
                  <span className="text-oj-muted"> · secure card payment via Stripe</span>
                </span>
              </label>
            ) : null}
            {data?.payment.codEnabled ? (
              <label className={`flex cursor-pointer items-center gap-4 rounded-[2px] border px-6 py-5 transition-all duration-300 ${paymentMethod === "cod" ? "border-oj-forest bg-oj-pearl shadow-[0_10px_30px_-22px_rgba(48,40,32,0.45)]" : "border-oj-taupe/50 bg-white hover:border-oj-taupe"}`}>
                <input type="radio" name="payment" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="accent-oj-forest" />
                <span className="font-body text-sm text-oj-ink">
                  <span className="font-600 text-oj-forest">Cash on delivery</span>
                  <span className="text-oj-muted"> · pay when it arrives</span>
                </span>
              </label>
            ) : null}
            {data && !data.payment.gateway && !data.payment.codEnabled ? (
              <FormAlert tone="error">
                No payment methods are configured yet. The owner needs to add gateway keys in the
                environment or enable cash on delivery in Settings.
              </FormAlert>
            ) : null}
          </div>
        </section>
      </div>

      <aside aria-label="Order summary" className="h-fit rounded-[2px] border border-oj-taupe/40 bg-white p-7 sm:p-9 lg:col-span-2 lg:sticky lg:top-28">
        <h2 className="font-display text-[28px] font-400 leading-none text-oj-forest">Your ritual</h2>
        <ul className="mt-7 flex flex-col gap-4 border-b border-oj-taupe/40 pb-6">
          {(data?.cart.items ?? cart?.items ?? []).map((item) => (
            <li key={item.variantSku} className="flex justify-between gap-4 font-body text-sm text-oj-ink">
              <span className="text-oj-ink">
                {item.name} <span className="text-oj-muted">· {item.variantLabel} × {item.quantity}</span>
              </span>
              <span>{formatPaise(item.lineTotalPaise)}</span>
            </li>
          ))}
        </ul>

        {/* Promo Code section */}
        <div className="flex flex-col gap-2 border-b border-oj-taupe/40 py-5">
          <label htmlFor="coupon" className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
            Have a Promo Code?
          </label>
          <div className="flex gap-2">
            <input
              id="coupon"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Enter promo code"
              className="min-w-0 flex-1 rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3 font-body text-sm uppercase tracking-[0.12em] text-oj-ink placeholder:normal-case placeholder:tracking-normal outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
            />
            <button
              type="button"
              onClick={() => setAppliedCoupon(couponInput.trim())}
              className="shrink-0 rounded-[2px] border border-oj-forest/25 px-5 py-3 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
            >
              Apply
            </button>
          </div>
          {data?.quote.coupon?.valid ? (
            <p className="pt-2 font-body text-xs text-oj-gold-text flex items-center justify-between">
              <span>
                Code <strong>{data.quote.coupon.code}</strong> applied
                {data.quote.coupon.freeShipping ? " — shipping is on us." : "."}
              </span>
              <button type="button" onClick={() => { setAppliedCoupon(""); setCouponInput(""); }} className="underline underline-offset-2">
                Remove
              </button>
            </p>
          ) : null}
        </div>

        {/* Gift Card section */}
        <div className="flex flex-col gap-2 border-b border-oj-taupe/40 py-5">
          <label htmlFor="gift-card-code" className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
            Have a Gift Card?
          </label>
          <div className="flex gap-2">
            <input
              id="gift-card-code"
              value={giftCardInput}
              onChange={(e) => setGiftCardInput(e.target.value.toUpperCase())}
              placeholder="Enter gift card code"
              className="min-w-0 flex-1 rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3 font-body text-sm uppercase tracking-[0.12em] text-oj-ink placeholder:normal-case placeholder:tracking-normal outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
            />
            <button
              type="button"
              onClick={() => void redeemGiftCard()}
              disabled={validatingGiftCard}
              className="shrink-0 rounded-[2px] border border-oj-forest/25 px-5 py-3 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
            >
              {validatingGiftCard ? "..." : "Redeem"}
            </button>
          </div>
          {giftCardError ? (
            <p className="pt-1 font-body text-xs text-red-600">{giftCardError}</p>
          ) : null}
          {appliedGiftCard ? (
            <p className="pt-2 font-body text-xs text-emerald-700 flex items-center justify-between">
              <span>
                Gift Card <strong>{appliedGiftCard.code}</strong> applied ({formatPaise(appliedGiftCard.remainingBalancePaise)} available)
              </span>
              <button type="button" onClick={removeGiftCard} className="underline underline-offset-2 text-oj-muted hover:text-red-600">
                Remove
              </button>
            </p>
          ) : null}
        </div>

        <dl className="flex flex-col gap-3.5 py-6 font-body text-sm text-oj-ink">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(subtotal)}</dd></div>
          {discount > 0 ? (
            <div className="flex justify-between text-oj-gold-text"><dt>Coupon Discount</dt><dd>− {formatPaise(discount)}</dd></div>
          ) : null}
          {giftCardDeduction > 0 ? (
            <div className="flex justify-between text-emerald-700"><dt>Gift Card Applied</dt><dd>− {formatPaise(giftCardDeduction)}</dd></div>
          ) : null}
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{selectedShipping ? (shippingPaise === 0 ? "Complimentary" : formatPaise(shippingPaise)) : "—"}</dd>
          </div>
          {data?.quote.taxPaise ? (
            <div className="flex justify-between text-oj-muted">
              <dt>Includes {data.quote.taxName ?? "GST"}</dt>
              <dd>{formatPaise(data.quote.taxPaise)}</dd>
            </div>
          ) : null}
        </dl>
        <div className="flex items-baseline justify-between border-t border-oj-taupe/40 pt-6">
          <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest">Total</span>
          <span className="font-display text-[30px] leading-none text-oj-forest">{formatPaise(totalPaise)}</span>
        </div>

        <div className="mt-8">
          <SubmitButton pending={placing}>
            {paymentMethod === "cod" ? "Place order" : "Place order & pay"}
          </SubmitButton>
        </div>
        <p className="mt-4 text-center font-body text-[11px] tracking-[0.04em] text-oj-muted">
          Prices include GST. No surprises at the door.
        </p>
      </aside>
    </form>
  );
}
