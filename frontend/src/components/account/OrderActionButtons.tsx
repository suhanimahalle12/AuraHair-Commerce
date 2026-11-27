"use client";

import { useCart } from "@/components/cart/CartProvider";
import { useToast } from "@/components/ui/ToastProvider";
import Link from "next/link";
import { RequestReturnButton } from "./RequestReturnButton";

interface OrderItemPayload {
  name: string;
  /** Product slug for re-adding to cart; null if the product no longer exists. */
  slug: string | null;
  variantSku: string;
  quantity: number;
  unitPricePaise: number;
}

interface OrderActionButtonsProps {
  orderNumber: string;
  status: string;
  email: string;
  items: OrderItemPayload[];
  hasReturnRequest: boolean;
}

export function OrderActionButtons({
  orderNumber,
  status,
  email,
  items,
  hasReturnRequest,
}: OrderActionButtonsProps) {
  const { addItem } = useCart();
  const { toast } = useToast();

  async function handleBuyAgain() {
    try {
      const available = items.filter((item): item is OrderItemPayload & { slug: string } => Boolean(item.slug));
      let added = 0;
      for (const item of available) {
        if (await addItem(item.slug, item.variantSku, item.quantity)) added++;
      }
      if (added === items.length) {
        toast(`Items from Order #${orderNumber} added to your cart!`);
      } else if (added > 0) {
        toast(`Some items from Order #${orderNumber} are no longer available; the rest were added.`, "error");
      } else {
        toast("Could not add items to cart. Please try again.", "error");
      }
    } catch {
      toast("Could not add items to cart. Please try again.", "error");
    }
  }

  function handleDownloadInvoice() {
    window.print();
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-oj-taupe/40 mt-3 font-body">
      {/* Track Order */}
      <Link
        href={`/track-order?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`}
        onClick={(e) => e.stopPropagation()}
        className="rounded-[2px] border border-oj-forest/25 px-3 py-1.5 text-[11px] font-600 uppercase tracking-[0.14em] text-oj-forest duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream transition-colors"
      >
        Track Order
      </Link>

      {/* Download Invoice */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleDownloadInvoice();
        }}
        className="rounded-[2px] border border-oj-forest/25 px-3 py-1.5 text-[11px] font-600 uppercase tracking-[0.14em] text-oj-forest duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream transition-colors"
      >
        Download Invoice
      </button>

      {/* Buy Again */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void handleBuyAgain();
        }}
        className="rounded-[2px] border border-oj-forest/25 px-3 py-1.5 text-[11px] font-600 uppercase tracking-[0.14em] text-oj-forest duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream transition-colors"
      >
        Buy Again
      </button>

      {/* Request Return (Only for delivered & eligible orders) */}
      {status === "delivered" && !hasReturnRequest ? (
        <RequestReturnButton orderNumber={orderNumber} items={items} />
      ) : null}
    </div>
  );
}
