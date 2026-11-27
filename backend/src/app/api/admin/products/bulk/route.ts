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

/** Normalize header strings: strip BOM, zero-width chars, quotes, and convert spaces/hyphens to underscores */
function normalizeHeader(str: string): string {
  return str
    .replace(/^[\uFEFF\u200B-\u200D\uFFFD"'\s]+|["'\s]+$/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s\-_]+/g, "_");
}

/** Detect delimiter (, or ; or \t) from the header line */
function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/)[0] || "";
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;

  if (semiCount > commaCount && semiCount > tabCount) return ";";
  if (tabCount > commaCount && tabCount > semiCount) return "\t";
  return ",";
}

/** Robust CSV parser — handles quotes, custom delimiters, CRLF/LF line breaks, and BOM */
function parseCsv(text: string): string[][] {
  // Strip UTF-8 Byte Order Mark (BOM) if present at the start of text
  const cleanText = text.replace(/^(?:\uFEFF|\u00EF\u00BB\u00BF)+/, "");
  const delimiter = detectDelimiter(cleanText);

  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const c = cleanText[i];
    if (inQuotes) {
      if (c === '"') {
        if (cleanText[i + 1] === '"') {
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
    } else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && cleanText[i + 1] === "\n") i++;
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

const bodySchema = z.object({ csv: z.string().min(1).max(5_000_000) });

/**
 * Products → Bulk Upload: CSV import, one row per product.
 * Re-running the same file is safe — rows are matched and upserted by SKU.
 * Accepts Excel and Google Sheets CSV exports with UTF-8 BOM support.
 * Required columns: name, format, sku, variant_label, price_rupees, stock
 */
export const POST = withErrorHandling("admin/products/bulk", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, bodySchema);
  if (bad) return bad;

  const table = parseCsv(data.csv);
  if (table.length < 2) {
    return jsonError(400, "empty_csv", "CSV file is empty or missing data rows. Please ensure it contains a header row and product rows.");
  }

  const rawHeader = table[0]!;
  const header = rawHeader.map(normalizeHeader);
  const missing = REQUIRED_HEADERS.filter((req) => !header.includes(req));

  if (missing.length > 0) {
    const foundColumns = header.filter(Boolean).join(", ");
    return jsonError(
      400,
      "missing_columns",
      `Missing required column(s): ${missing.join(", ")}. Found header column(s): ${foundColumns || "none"}`
    );
  }

  const colIndex = Object.fromEntries(header.map((h, i) => [h, i]));

  await connectDb();
  const results: RowResult[] = [];

  for (let r = 1; r < table.length; r++) {
    const cells = table[r]!;
    const get = (key: string) => {
      const idx = colIndex[key];
      return idx !== undefined ? (cells[idx] ?? "").trim() : "";
    };

    const rawSku = get("sku");
    const sku = rawSku ? rawSku.toUpperCase() : `SKU-ROW-${r + 1}`;

    try {
      const name = get("name");
      if (!name) {
        results.push({ row: r + 1, sku, action: "error", message: "Product name is required" });
        continue;
      }

      const format = get("format").toLowerCase();
      if (!(PRODUCT_FORMATS as readonly string[]).includes(format)) {
        results.push({
          row: r + 1,
          sku,
          action: "error",
          message: `Unknown format "${get("format")}" — expected one of: ${PRODUCT_FORMATS.join(", ")}`,
        });
        continue;
      }

      const priceRupeesVal = Number(get("price_rupees"));
      const pricePaise = Math.round(priceRupeesVal * 100);
      const stockOnHand = Number(get("stock"));

      if (!Number.isFinite(priceRupeesVal) || pricePaise <= 0) {
        results.push({ row: r + 1, sku, action: "error", message: "price_rupees must be a positive number" });
        continue;
      }
      if (!Number.isFinite(stockOnHand) || stockOnHand < 0) {
        results.push({ row: r + 1, sku, action: "error", message: "stock must be zero or a positive number" });
        continue;
      }

      const variantLabel = get("variant_label") || "Default";
      const statusInput = get("status").toLowerCase();
      const status = (["draft", "active", "archived"].includes(statusInput) ? statusInput : "draft") as
        | "draft"
        | "active"
        | "archived";
      const shortDescription = get("short_description") || undefined;

      // Upsert logic: check by SKU first, then by name & format
      let existing = await ProductModel.findOne({ "variants.sku": sku });
      if (!existing && name) {
        existing = await ProductModel.findOne({ name, format });
      }

      if (existing) {
        existing.name = name;
        existing.format = format as typeof PRODUCT_FORMATS[number];
        if (statusInput) existing.status = status;
        if (shortDescription) existing.shortDescription = shortDescription;

        const variant = existing.variants.find((v) => v.sku === sku);
        const firstVariant = existing.variants[0];
        if (variant) {
          variant.pricePaise = pricePaise;
          variant.stockOnHand = stockOnHand;
          if (variantLabel) variant.label = variantLabel;
        } else if (firstVariant) {
          // Update default variant
          firstVariant.sku = sku;
          firstVariant.pricePaise = pricePaise;
          firstVariant.stockOnHand = stockOnHand;
          if (variantLabel) firstVariant.label = variantLabel;
        } else {
          existing.variants.push({
            sku,
            label: variantLabel,
            pricePaise,
            stockOnHand,
            stockReserved: 0,
            isDefault: true,
          });
        }

        await existing.save();
        results.push({ row: r + 1, sku, action: "updated", message: `${existing.name} (${sku}) updated` });
        continue;
      }

      const candidate = {
        name,
        format,
        status,
        shortDescription,
        variants: [
          {
            sku,
            label: variantLabel,
            pricePaise,
            stockOnHand,
            isDefault: true,
          },
        ],
      };

      const parsed = adminProductSchema.safeParse(candidate);
      if (!parsed.success) {
        results.push({
          row: r + 1,
          sku,
          action: "error",
          message: parsed.error.issues[0]?.message ?? "Validation failed",
        });
        continue;
      }

      const doc = await ProductModel.create(parsed.data);
      results.push({ row: r + 1, sku, action: "created", message: `${doc.name} (${sku}) created` });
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
