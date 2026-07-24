import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { adminProductSchema } from "@/lib/validation/adminProduct";
import { ProductModel } from "@backend/models";
import { PRODUCT_FORMATS } from "@backend/models/Product";

export const dynamic = "force-dynamic";

const REQUIRED_HEADERS = ["name", "format", "sku", "variant_label", "price_rupees", "stock"] as const;

interface RowResult {
  row: number;
  sku: string;
  action: "created" | "updated" | "error";
  message: string;
}

/** Minimal CSV line splitter — handles double-quoted fields with embedded commas/quotes. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      field = "";
      row = [];
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const bodySchema = z.object({ csv: z.string().min(1).max(2_000_000) });

/**
 * Products → Bulk Upload: CSV import, one row per product (single default
 * variant). Re-running the same file is safe — rows are upserted by SKU
 * through the same adminProductSchema every other product write uses.
 * Columns: name, format, sku, variant_label, price_rupees, stock, status?, short_description?
 */
export const POST = withErrorHandling("admin/products/bulk", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, bodySchema);
  if (bad) return bad;

  const table = parseCsv(data.csv);
  if (table.length < 2) return jsonError(400, "empty_csv", "CSV needs a header row plus at least one data row");

  const header = table[0]!.map((h) => h.trim().toLowerCase());
  const missing = REQUIRED_HEADERS.filter((h) => !header.includes(h));
  if (missing.length > 0) {
    return jsonError(400, "missing_columns", `Missing required column(s): ${missing.join(", ")}`);
  }
  const colIndex = Object.fromEntries(header.map((h, i) => [h, i]));

  await connectDb();
  const results: RowResult[] = [];

  for (let r = 1; r < table.length; r++) {
    const cells = table[r]!;
    const get = (key: string) => (colIndex[key] !== undefined ? (cells[colIndex[key]] ?? "").trim() : "");
    const sku = get("sku").toUpperCase();

    try {
      const format = get("format").toLowerCase();
      if (!(PRODUCT_FORMATS as readonly string[]).includes(format)) {
        results.push({ row: r + 1, sku, action: "error", message: `Unknown format "${get("format")}" — expected one of ${PRODUCT_FORMATS.join(", ")}` });
        continue;
      }
      const pricePaise = Math.round(Number(get("price_rupees")) * 100);
      const stockOnHand = Number(get("stock"));
      if (!Number.isFinite(pricePaise) || pricePaise <= 0) {
        results.push({ row: r + 1, sku, action: "error", message: "price_rupees must be a positive number" });
        continue;
      }
      if (!Number.isFinite(stockOnHand) || stockOnHand < 0) {
        results.push({ row: r + 1, sku, action: "error", message: "stock must be zero or a positive number" });
        continue;
      }

      const existing = await ProductModel.findOne({ "variants.sku": sku });
      if (existing) {
        const variant = existing.variants.find((v) => v.sku === sku);
        if (!variant) throw new Error("SKU matched at query time but not in the loaded document");
        variant.pricePaise = pricePaise;
        variant.stockOnHand = stockOnHand;
        variant.label = get("variant_label") || variant.label;
        await existing.save();
        results.push({ row: r + 1, sku, action: "updated", message: `${existing.name} — price/stock updated` });
        continue;
      }

      const candidate = {
        name: get("name"),
        format,
        status: (["draft", "active", "archived"].includes(get("status")) ? get("status") : "draft") as "draft" | "active" | "archived",
        shortDescription: get("short_description") || undefined,
        variants: [
          {
            sku,
            label: get("variant_label"),
            pricePaise,
            stockOnHand,
            isDefault: true,
          },
        ],
      };
      const parsed = adminProductSchema.safeParse(candidate);
      if (!parsed.success) {
        results.push({ row: r + 1, sku, action: "error", message: parsed.error.issues[0]?.message ?? "Validation failed" });
        continue;
      }
      const doc = await ProductModel.create(parsed.data);
      results.push({ row: r + 1, sku, action: "created", message: `${doc.name} created` });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      results.push({ row: r + 1, sku, action: "error", message });
    }
  }

  const created = results.filter((r) => r.action === "created").length;
  const updated = results.filter((r) => r.action === "updated").length;
  const errors = results.filter((r) => r.action === "error").length;

  if (created + updated > 0) {
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: "products.bulk-upload",
      entityType: "Product",
      after: { created, updated, errors },
    });
    revalidateStorefront();
  }

  return NextResponse.json({ results, summary: { created, updated, errors, total: results.length } });
});
