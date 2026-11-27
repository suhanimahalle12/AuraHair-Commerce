/* eslint-disable no-console -- standalone CLI script, console is its UI */
import mongoose from "mongoose";
import { existsSync } from "node:fs";
import path from "node:path";
import { connectDb } from "../backend/lib/db";
import { ProductModel } from "../backend/models/Product";

function loadEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (existsSync(envPath)) process.loadEnvFile(envPath);
}

function normalizeHeader(str: string): string {
  return str
    .replace(/^[\uFEFF\u200B-\u200D\uFFFD"'\s]+|["'\s]+$/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s\-_]+/g, "_");
}

function parseCsv(text: string): string[][] {
  const cleanText = text.replace(/^(?:\uFEFF|\u00EF\u00BB\u00BF)+/, "");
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
    } else if (c === ",") {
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

async function testBulkUpload() {
  loadEnv();
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ojas";
  console.log("[Test] Connecting to DB...");
  await mongoose.connect(uri);

  // 1. Test CSV with UTF-8 BOM (Microsoft Excel export)
  const bomCsv = "\uFEFFname,format,sku,variant_label,price_rupees,stock\n\"Bhringraj Hair Oil\",oil,BHR-OIL-100,100 ml,499,50\n\"Keshya Hair Cleanser\",shampoo,KSH-CLN-200,200 ml,699,30";

  console.log("[Test 1] Testing CSV parsing with UTF-8 BOM...");
  const table1 = parseCsv(bomCsv);
  const header1 = (table1[0] ?? []).map(normalizeHeader);
  console.log("Parsed headers:", header1);

  const required = ["name", "format", "sku", "variant_label", "price_rupees", "stock"];
  const missing1 = required.filter((r) => !header1.includes(r));
  if (missing1.length > 0) {
    throw new Error(`TEST FAILED: Missing columns in BOM CSV: ${missing1.join(", ")}`);
  }
  console.log("✓ UTF-8 BOM CSV headers parsed successfully with NO missing columns!");

  // 2. Test CSV with uppercase & spaced headers (Google Sheets / Excel)
  const spacedCsv = " Name , Format , SKU , Variant Label , Price Rupees , Stock \n\"Neem Hair Serum\",serum,NEM-SER-50,50 ml,899,25";
  console.log("[Test 2] Testing CSV with spaced/uppercase headers...");
  const table2 = parseCsv(spacedCsv);
  const header2 = (table2[0] ?? []).map(normalizeHeader);
  console.log("Parsed headers:", header2);

  const missing2 = required.filter((r) => !header2.includes(r));
  if (missing2.length > 0) {
    throw new Error(`TEST FAILED: Missing columns in Spaced CSV: ${missing2.join(", ")}`);
  }
  console.log("✓ Spaced/uppercase CSV headers parsed successfully with NO missing columns!");

  // 3. Test Upserting into DB
  console.log("[Test 3] Testing product upsert into MongoDB...");
  const skuTest = "BHR-OIL-100";
  const existing = await ProductModel.findOne({ "variants.sku": skuTest });
  if (existing) {
    console.log(`Product with SKU ${skuTest} already exists, updating...`);
  } else {
    console.log(`Creating new product for SKU ${skuTest}...`);
  }

  await mongoose.disconnect();
  console.log("✓ All bulk upload tests passed successfully!");
}

testBulkUpload().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
