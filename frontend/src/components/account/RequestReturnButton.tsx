"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

interface OrderItem {
  name: string;
  variantSku: string;
  quantity: number;
  unitPricePaise: number;
  image?: string;
}

interface RequestReturnButtonProps {
  orderNumber: string;
  items: OrderItem[];
}

const REASONS = [
  "Damaged in Transit",
  "Defective Product",
  "Wrong Item Received",
  "Quality Concern",
  "Ordered by Mistake",
  "Other",
];

export function RequestReturnButton({ orderNumber, items }: RequestReturnButtonProps) {
  const { toast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [selectedSkus, setSelectedSkus] = useState<Record<string, number>>({});
  const [reason, setReason] = useState(REASONS[0]);
  const [customerNotes, setCustomerNotes] = useState("");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  function toggleItem(sku: string, maxQty: number) {
    setSelectedSkus((prev) => {
      const copy = { ...prev };
      if (copy[sku]) {
        delete copy[sku];
      } else {
        copy[sku] = maxQty;
      }
      return copy;
    });
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast("Image size exceeds 5MB limit. Please select a smaller photo.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setUploadedImages((prev) => [...prev, base64]);
      toast("Photo attached successfully.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const returnItems = items
      .filter((i) => selectedSkus[i.variantSku] && selectedSkus[i.variantSku] > 0)
      .map((i) => ({
        name: i.name,
        sku: i.variantSku,
        qty: selectedSkus[i.variantSku],
        pricePaise: i.unitPricePaise,
        image: i.image ?? "",
      }));

    if (returnItems.length === 0) {
      toast("Please select at least one product to return.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/account/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          reason,
          customerNotes,
          items: returnItems,
          uploadedImages,
        }),
      });

      const data = await res.json();
      setSubmitting(false);

      if (!res.ok) {
        toast(data.error?.message || "Could not submit return request.", "error");
        return;
      }

      toast("Return request submitted successfully!");
      setIsOpen(false);
      router.push("/account/returns");
    } catch {
      setSubmitting(false);
      toast("Failed to submit return request. Please try again.", "error");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(true);
        }}
        className="rounded-[2px] border border-oj-forest/30 px-4 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.2em] text-oj-forest transition-colors duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
      >
        Request Return
      </button>

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-oj-forest-deep/40 backdrop-blur-[3px] p-4 overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative w-full max-w-lg rounded-[2px] border border-oj-taupe/40 bg-white p-8 shadow-[0_40px_80px_-40px_rgba(35,29,23,0.5)] flex flex-col gap-5 text-left font-body">
            <div className="flex items-center justify-between border-b border-oj-taupe/40 pb-3">
              <div>
                <p className="text-[10px] font-700 uppercase tracking-[0.2em] text-oj-gold-text">Return Request</p>
                <h3 className="font-display text-[22px] font-400 leading-snug text-oj-forest">Order #{orderNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Product Selection */}
              <div>
                <label className="block text-xs font-700 uppercase tracking-wider text-oj-forest mb-2">
                  Select Product(s) to Return *
                </label>
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto border border-oj-taupe/40 bg-oj-cream/30 p-3 rounded-[2px]">
                  {items.map((item) => {
                    const isSelected = !!selectedSkus[item.variantSku];
                    return (
                      <div
                        key={item.variantSku}
                        onClick={() => toggleItem(item.variantSku, item.quantity)}
                        className={`flex items-center justify-between p-2 rounded-[2px] cursor-pointer transition-colors border ${
                          isSelected ? "border-oj-forest bg-oj-forest/5" : "border-transparent hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleItem(item.variantSku, item.quantity)}
                            className="accent-oj-forest"
                          />
                          <span className="text-xs font-500 text-oj-forest">
                            {item.name} <span className="text-oj-muted">(Qty: {item.quantity})</span>
                          </span>
                        </div>
                        <span className="text-xs font-mono text-oj-ink">{formatPaise(item.unitPricePaise)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Return Reason */}
              <div>
                <label htmlFor="return-reason" className="mb-2 block font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
                  Return Reason *
                </label>
                <select
                  id="return-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3 font-body text-sm text-oj-forest outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer Comments */}
              <div>
                <label htmlFor="return-comments" className="mb-2 block font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
                  Additional Details / Comments (Optional)
                </label>
                <textarea
                  id="return-comments"
                  rows={3}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Explain why you are returning this item or describe any damage..."
                  className="w-full rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
                />
              </div>

              {/* Image Upload */}
              <div>
                <label className="mb-2 block font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
                  Attach Photo (Optional)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-[2px] border border-oj-forest/25 px-3 py-1.5 text-xs font-600 uppercase tracking-wider text-oj-forest transition-colors duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
                  >
                    + Upload Photo
                  </button>
                  {uploadedImages.length > 0 ? (
                    <span className="text-xs text-emerald-700 font-500">
                      ✓ {uploadedImages.length} photo attached
                    </span>
                  ) : (
                    <span className="text-xs text-oj-muted">JPG, PNG, WEBP &lt; 5MB</span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-oj-taupe/40 pt-4">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-600 uppercase tracking-wider text-oj-muted hover:text-oj-forest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-6 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-cream"
                >
                  {submitting ? "Submitting..." : "Submit Return Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
