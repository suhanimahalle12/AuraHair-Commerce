"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AButton,
  AField,
  AInput,
  ATextArea,
  RupeeInput,
  StatusChip,
  useAdminApi,
} from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface VariantInput {
  sku: string;
  label: string;
  pricePaise: number;
  compareAtPricePaise?: number;
  stockOnHand: number;
  weightGrams?: number;
  isDefault: boolean;
}

interface ImageInput {
  url: string;
  alt: string;
  order: number;
}

export default function CreateProductAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. PRODUCT DETAILS
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [autoSlug, setAutoSlug] = useState(true);
  const [format, setFormat] = useState("oil");
  const [category, setCategory] = useState("Hair Care");
  const [subcategory, setSubcategory] = useState("Botanical Oils");
  const [brand, setBrand] = useState("OJAS Atelier");
  const [status, setStatus] = useState<"draft" | "active" | "archived">("active");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");

  // 2. MEDIA
  const [images, setImages] = useState<ImageInput[]>([
    {
      url: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=800&q=80",
      alt: "Hero Product Oil Bottle",
      order: 0,
    },
  ]);

  // 3. PRICING & 4. INVENTORY
  const [sellingPricePaise, setSellingPricePaise] = useState<number>(245000); // ₹2,450
  const [compareAtPricePaise, setCompareAtPricePaise] = useState<number>(295000); // ₹2,950
  const [costPricePaise, setCostPricePaise] = useState<number>(110000); // ₹1,100
  const [taxClass, setTaxClass] = useState("GST 18% Standard");
  const [sku, setSku] = useState("OJAS-BHR-100");
  const [stockOnHand, setStockOnHand] = useState<number>(45);
  const [lowStockAlert, setLowStockAlert] = useState<number>(5);
  const [barcode, setBarcode] = useState("8901234567890");
  const [weightGrams, setWeightGrams] = useState<number>(250);

  // 5. VARIANTS
  const [variants, setVariants] = useState<VariantInput[]>([
    {
      sku: "OJAS-BHR-100",
      label: "100 ml Ritual Bottle",
      pricePaise: 245000,
      compareAtPricePaise: 295000,
      stockOnHand: 45,
      weightGrams: 250,
      isDefault: true,
    },
    {
      sku: "OJAS-BHR-200",
      label: "200 ml Grand Ritual Bottle",
      pricePaise: 440000,
      compareAtPricePaise: 520000,
      stockOnHand: 20,
      weightGrams: 450,
      isDefault: false,
    },
  ]);

  // 6. SEO
  const [seoTitle, setSeoTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  // States & Modals
  const [saving, setSaving] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Auto-slug generator
  function handleNameChange(val: string) {
    setName(val);
    if (autoSlug) {
      const generated = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 80);
      setSlug(generated);
    }
  }

  // Image Upload handler (< 5MB limit check)
  function handleImageFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    for (const file of files) {
      const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!allowed.includes(file.type)) {
        toast(`File ${file.name} is not a valid image (JPG, PNG, WEBP).`, "error");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast(`File ${file.name} exceeds 5MB size limit.`, "error");
        continue;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const url = reader.result as string;
        setImages((prev) => [
          ...prev,
          { url, alt: file.name.split(".")[0] ?? file.name, order: prev.length },
        ]);
        toast(`Image ${file.name} uploaded successfully.`);
      };
      reader.readAsDataURL(file);
    }
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
    toast("Image removed.");
  }

  function setFeaturedImage(index: number) {
    setImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        order: i === index ? 0 : i + 1,
      })).sort((a, b) => a.order - b.order)
    );
    toast("Featured hero image updated.");
  }

  // Variant Actions
  function addVariant() {
    const num = variants.length + 1;
    setVariants((prev) => [
      ...prev,
      {
        sku: `${sku || "OJAS-SKU"}-${num * 50}`,
        label: `${num * 50} ml Custom Size`,
        pricePaise: sellingPricePaise,
        stockOnHand: 10,
        weightGrams: 150,
        isDefault: prev.length === 0,
      },
    ]);
    toast("New variant row added.");
  }

  function removeVariant(index: number) {
    if (variants.length <= 1) {
      toast("At least 1 product variant is required.", "error");
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
    toast("Variant removed.");
  }

  function updateVariant(index: number, patch: Partial<VariantInput>) {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, ...patch } : v))
    );
  }

  // Save / Publish Action
  async function submitProduct(targetStatus: "draft" | "active" | "archived") {
    if (!name.trim()) {
      toast("Product Name is required.", "error");
      return;
    }
    if (!slug.trim()) {
      toast("Product Slug is required.", "error");
      return;
    }
    if (variants.length === 0) {
      toast("At least one product variant is required.", "error");
      return;
    }

    setSaving(true);

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      status: targetStatus,
      format,
      shortDescription,
      description: description || `<p>${shortDescription}</p>`,
      benefits: ["Scalp Nourishment", "Root Strength", "Ayurvedic Shine"],
      howToUse: "Apply 5-10 drops directly onto clean scalp. Massage gently for 5 minutes.",
      fullIngredientsList: "Sesamum Indicum (Sesame) Seed Oil, Eclipta Alba (Bhringraj), Centella Asiatica (Gotu Kola), Emblica Officinalis (Amla), Natural Tocopherol.",
      hairTypes: ["all"],
      variants: variants.map((v) => ({
        sku: v.sku.toUpperCase().trim(),
        label: v.label.trim(),
        pricePaise: Math.max(200000, v.pricePaise || 200000),
        compareAtPricePaise: v.compareAtPricePaise || undefined,
        stockOnHand: Math.max(0, v.stockOnHand || 0),
        weightGrams: v.weightGrams || 250,
        isDefault: v.isDefault,
      })),
      images: images.map((img, i) => ({
        url: img.url,
        alt: img.alt || name,
        order: i,
      })),
      subscription: { enabled: false, discountBps: 0 },
      seo: {
        title: seoTitle || name,
        description: metaDescription || shortDescription,
        slug: slug.trim(),
      },
    };

    const res = await api<{ item: { _id: string; slug: string } }>("/api/admin/products", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    setSaving(false);

    if (res?.item) {
      toast(`Product "${name}" successfully ${targetStatus === "active" ? "published live" : "saved as draft"}!`);
      router.push("/admin/products");
    }
  }

  const cardStyle = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4 shadow-xs";
  const h2Style = "font-display text-xl font-500 text-oj-forest border-b border-oj-forest/10 pb-3 flex items-center justify-between";

  return (
    <div className="flex flex-col gap-6 max-w-6xl pb-16">
      {/* Header & Main Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/products"
            className="font-body text-xs font-600 uppercase tracking-widest text-oj-ink/70 hover:text-oj-gold"
          >
            ← Back to All Products
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-display text-3xl font-500 text-oj-forest">Create Product</h1>
            <StatusChip value={status} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AButton tone="ghost" onClick={() => setIsPreviewOpen(true)}>
            👁 Preview Product
          </AButton>
          <AButton tone="ghost" onClick={() => void submitProduct("draft")} disabled={saving}>
            Save as Draft
          </AButton>
          <AButton onClick={() => void submitProduct("active")} disabled={saving}>
            {saving ? "Publishing…" : "Publish Product →"}
          </AButton>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">

          {/* 1. PRODUCT DETAILS */}
          <section aria-label="Product Details" className={cardStyle}>
            <h2 className={h2Style}>1. Product Details</h2>

            <AField label="Product Name *">
              <AInput
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Bhringraj &amp; Kansa Scalp Elixir"
              />
            </AField>

            <div className="grid gap-4 sm:grid-cols-2">
              <AField label="Product Slug / URL Handle *">
                <div className="relative flex items-center">
                  <AInput
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setAutoSlug(false);
                    }}
                    placeholder="bhringraj-kansa-scalp-elixir"
                  />
                </div>
              </AField>

              <AField label="Format / Product Type">
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
                >
                  <option value="oil">Hair Oil</option>
                  <option value="shampoo">Cleanser / Shampoo</option>
                  <option value="serum">Scalp Serum</option>
                  <option value="scalp-treatment">Scalp Treatment</option>
                  <option value="hair-mask">Masque</option>
                </select>
              </AField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <AField label="Category">
                <AInput value={category} onChange={(e) => setCategory(e.target.value)} />
              </AField>
              <AField label="Subcategory">
                <AInput value={subcategory} onChange={(e) => setSubcategory(e.target.value)} />
              </AField>
              <AField label="Brand / Line">
                <AInput value={brand} onChange={(e) => setBrand(e.target.value)} />
              </AField>
            </div>

            <AField label="Short Description (Subtitle / Cards)">
              <AInput
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Handcrafted overnight scalp revitalizer infused with 18 rare Ayurvedic herbs."
              />
            </AField>

            <AField label="Full Description (Rich Text)">
              <ATextArea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter rich product description, botanical ingredients, formulation notes, ritual instructions..."
              />
            </AField>
          </section>

          {/* 2. PRODUCT MEDIA */}
          <section aria-label="Product Media" className={cardStyle}>
            <h2 className={h2Style}>
              <span>2. Product Media</span>
              <span className="font-body text-xs text-oj-ink/60">Upload JPG, PNG, WEBP (&lt; 5MB)</span>
            </h2>

            {/* Dropzone Upload Button */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer border-2 border-dashed border-oj-forest/20 bg-oj-forest/5 p-8 text-center rounded-lg hover:border-oj-gold transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={handleImageFiles}
              />
              <p className="font-body text-sm font-600 text-oj-forest">
                📸 Click or drag &amp; drop images here to upload
              </p>
              <p className="mt-1 font-body text-xs text-oj-ink/70">
                Support JPG, PNG, WEBP up to 5MB. First image will be marked as Featured Hero.
              </p>
            </div>

            {/* Image Preview Grid */}
            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative group border border-oj-forest/15 bg-white p-2 rounded flex flex-col gap-2 shadow-xs"
                  >
                    <div
                      className="h-32 w-full rounded bg-cover bg-center border border-oj-forest/10"
                      style={{ backgroundImage: `url('${img.url}')` }}
                    />
                    {idx === 0 ? (
                      <span className="absolute top-3 left-3 rounded bg-oj-gold px-2 py-0.5 font-body text-[10px] font-700 uppercase tracking-widest text-black shadow-xs">
                        ★ Featured
                      </span>
                    ) : null}
                    <div className="flex items-center justify-between gap-1">
                      {idx !== 0 ? (
                        <button
                          type="button"
                          onClick={() => setFeaturedImage(idx)}
                          className="font-body text-[10px] font-600 text-oj-forest hover:text-oj-gold"
                        >
                          Make Featured
                        </button>
                      ) : (
                        <span className="font-body text-[10px] text-oj-ink/60">Featured Image</span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="font-body text-[10px] font-600 text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* 5. PRODUCT VARIANTS */}
          <section aria-label="Product Variants" className={cardStyle}>
            <div className="flex items-center justify-between border-b border-oj-forest/10 pb-3">
              <div>
                <h2 className="font-display text-xl font-500 text-oj-forest">5. Product Variants</h2>
                <p className="font-body text-xs text-oj-ink/70">Sizes, volumes, SKUs and variant pricing.</p>
              </div>
              <AButton tone="ghost" onClick={addVariant}>
                + Add Variant
              </AButton>
            </div>

            <div className="flex flex-col gap-3">
              {variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 border border-oj-forest/15 bg-white/60 p-4 rounded items-end">
                  <div className="sm:col-span-3">
                    <AField label="Variant Label">
                      <AInput
                        value={v.label}
                        onChange={(e) => updateVariant(idx, { label: e.target.value })}
                        placeholder="100 ml"
                      />
                    </AField>
                  </div>
                  <div className="sm:col-span-3">
                    <AField label="Variant SKU">
                      <AInput
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, { sku: e.target.value.toUpperCase() })}
                      />
                    </AField>
                  </div>
                  <div className="sm:col-span-3">
                    <AField label="Price (₹)">
                      <RupeeInput
                        valuePaise={v.pricePaise}
                        onChange={(val) => updateVariant(idx, { pricePaise: val ?? 200000 })}
                      />
                    </AField>
                  </div>
                  <div className="sm:col-span-2">
                    <AField label="Stock">
                      <AInput
                        type="number"
                        min={0}
                        value={v.stockOnHand}
                        onChange={(e) => updateVariant(idx, { stockOnHand: Number(e.target.value) })}
                      />
                    </AField>
                  </div>
                  <div className="sm:col-span-1 flex items-center justify-center pb-2">
                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      className="font-body text-xs font-bold text-red-600 hover:text-red-800"
                      title="Remove variant"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 6. SEO */}
          <section aria-label="SEO Optimization" className={cardStyle}>
            <h2 className={h2Style}>6. Search Engine Optimization (SEO)</h2>
            <AField label="SEO Meta Title">
              <AInput
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={name || "Bhringraj & Kansa Scalp Elixir | OJAS Atelier"}
              />
            </AField>
            <AField label="SEO Meta Description">
              <ATextArea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder={shortDescription || "Buy authentic Ayurvedic hair oil formulation for scalp strength and hair growth."}
              />
            </AField>
            <div className="border border-oj-forest/10 bg-white/60 p-3 rounded font-body text-xs text-oj-ink/80">
              <p className="font-600 text-oj-forest">Search Engine Listing Preview:</p>
              <p className="text-blue-700 font-500 mt-1">{seoTitle || name || "Product Name"}</p>
              <p className="text-emerald-800 font-mono text-[11px]">https://ojas.atelier/products/{slug || "product-handle"}</p>
              <p className="text-oj-ink/70 mt-0.5">{metaDescription || shortDescription || "Product description preview..."}</p>
            </div>
          </section>
        </div>

        {/* Right Column (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* 3. PRICING */}
          <section aria-label="Pricing & Taxes" className={cardStyle}>
            <h2 className={h2Style}>3. Pricing &amp; Tax</h2>

            <AField label="Selling Price (₹) *">
              <RupeeInput
                valuePaise={sellingPricePaise}
                onChange={(val) => setSellingPricePaise(val ?? 200000)}
              />
            </AField>

            <AField label="Compare at Price / MSRP (₹)">
              <RupeeInput
                valuePaise={compareAtPricePaise}
                onChange={(val) => setCompareAtPricePaise(val ?? 0)}
              />
            </AField>

            <AField label="Cost Per Item (₹)">
              <RupeeInput
                valuePaise={costPricePaise}
                onChange={(val) => setCostPricePaise(val ?? 0)}
              />
            </AField>

            <AField label="Tax Class">
              <select
                value={taxClass}
                onChange={(e) => setTaxClass(e.target.value)}
                className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
              >
                <option value="GST 18% Standard">GST 18% (Standard Beauty &amp; Haircare)</option>
                <option value="GST 12% Reduced">GST 12% (Ayurvedic Medicine &amp; Herbals)</option>
                <option value="Exempt">Tax Exempt</option>
              </select>
            </AField>

            <AField label="Primary SKU">
              <AInput value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} />
            </AField>
          </section>

          {/* 4. INVENTORY */}
          <section aria-label="Inventory & Logistics" className={cardStyle}>
            <h2 className={h2Style}>4. Inventory &amp; Logistics</h2>

            <AField label="Stock Quantity (OnHand)">
              <AInput
                type="number"
                min={0}
                value={stockOnHand}
                onChange={(e) => setStockOnHand(Number(e.target.value))}
              />
            </AField>

            <AField label="Low Stock Threshold Alert">
              <AInput
                type="number"
                min={0}
                value={lowStockAlert}
                onChange={(e) => setLowStockAlert(Number(e.target.value))}
              />
            </AField>

            <AField label="Barcode (GTIN / UPC / ISBN)">
              <AInput value={barcode} onChange={(e) => setBarcode(e.target.value)} />
            </AField>

            <AField label="Weight (Grams)">
              <AInput
                type="number"
                min={0}
                value={weightGrams}
                onChange={(e) => setWeightGrams(Number(e.target.value))}
              />
            </AField>
          </section>

          {/* 7. ACTION BUTTONS & STATUS */}
          <section aria-label="Publish Status" className={cardStyle}>
            <h2 className={h2Style}>7. Status &amp; Save</h2>

            <AField label="Product Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "active" | "archived")}
                className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
              >
                <option value="active">Active (Live on Storefront)</option>
                <option value="draft">Draft (Hidden from Catalog)</option>
                <option value="archived">Archived (Discontinued)</option>
              </select>
            </AField>

            <div className="flex flex-col gap-3 pt-2">
              <AButton onClick={() => void submitProduct(status)} disabled={saving}>
                {saving ? "Saving…" : "Save & Publish Product"}
              </AButton>

              <AButton tone="ghost" onClick={() => void submitProduct("draft")} disabled={saving}>
                Save as Draft
              </AButton>

              <Link href="/admin/products" className="text-center font-body text-xs text-oj-ink/70 hover:text-red-700 pt-1">
                Cancel &amp; Discard Changes
              </Link>
            </div>
          </section>

        </div>
      </div>

      {/* Preview Modal */}
      {isPreviewOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <div>
                <span className="font-mono text-xs font-700 text-oj-gold uppercase tracking-wider">
                  Storefront Product Preview
                </span>
                <h2 className="font-display text-2xl font-500 text-oj-forest">{name || "Untitled Product"}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div
                className="h-64 w-full rounded-lg bg-cover bg-center border border-oj-forest/10 shadow-sm"
                style={{ backgroundImage: `url('${images[0]?.url || ""}')` }}
              />
              <div className="flex flex-col gap-3 font-body">
                <span className="text-xs font-600 uppercase tracking-widest text-oj-gold">{brand} · {format}</span>
                <h3 className="font-display text-2xl text-oj-forest">{name}</h3>
                <p className="text-xl font-mono font-600 text-oj-forest">
                  ₹{(sellingPricePaise / 100).toLocaleString("en-IN")}
                  {compareAtPricePaise ? (
                    <span className="ml-2 text-sm text-oj-ink/50 line-through font-normal">
                      ₹{(compareAtPricePaise / 100).toLocaleString("en-IN")}
                    </span>
                  ) : null}
                </p>
                <p className="text-sm text-oj-ink/80">{shortDescription || "No short description provided."}</p>
                <div className="mt-2 rounded bg-emerald-100 p-2 text-xs text-emerald-800 font-600">
                  ✓ In Stock ({stockOnHand} units) — Ready to dispatch
                </div>
              </div>
            </div>

            <AButton tone="ghost" onClick={() => setIsPreviewOpen(false)}>
              Close Preview
            </AButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
