import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { CategoryModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const DEFAULT_CATEGORIES = [
  { name: "Hair Oils", slug: "hair-oils", description: "Traditional Ayurvedic botanical scalp & root oils", parentCategory: "None (Root)", featured: true, displayOrder: 1, productCount: 14 },
  { name: "Hair Serums", slug: "hair-serums", description: "Lightweight leave-in luster & anti-frizz elixirs", parentCategory: "None (Root)", featured: true, displayOrder: 2, productCount: 8 },
  { name: "Shampoo", slug: "shampoo", description: "Sulphate-free botanical scalp cleansers", parentCategory: "None (Root)", featured: false, displayOrder: 3, productCount: 10 },
  { name: "Conditioner", slug: "conditioner", description: "Nourishing herbal post-wash rinses", parentCategory: "None (Root)", featured: false, displayOrder: 4, productCount: 6 },
  { name: "Hair Masks", slug: "hair-masks", description: "Deep conditioning overnight hair masques", parentCategory: "None (Root)", featured: true, displayOrder: 5, productCount: 5 },
  { name: "Scalp Care", slug: "scalp-care", description: "Clarifying & soothing scalp treatments", parentCategory: "None (Root)", featured: false, displayOrder: 6, productCount: 7 },
  { name: "Hair Growth", slug: "hair-growth", description: "Root activating Bhringraj & Rosemary formulas", parentCategory: "None (Root)", featured: true, displayOrder: 7, productCount: 9 },
  { name: "Herbal Powders", slug: "herbal-powders", description: "Pure Amla, Reetha, Shikakai & Hibiscus powders", parentCategory: "None (Root)", featured: false, displayOrder: 8, productCount: 12 },
  { name: "Hair Combos", slug: "hair-combos", description: "Complete 3-step Ayurvedic hair care kits", parentCategory: "None (Root)", featured: false, displayOrder: 9, productCount: 4 },
  { name: "Gift Sets", slug: "gift-sets", description: "Luxury packaging ritual gift boxes", parentCategory: "None (Root)", featured: true, displayOrder: 10, productCount: 6 },
  { name: "Best Sellers", slug: "best-sellers", description: "Customer favorite top-rated haircare rituals", parentCategory: "None (Root)", featured: true, displayOrder: 11, productCount: 15 },
  { name: "New Arrivals", slug: "new-arrivals", description: "Freshly formulated artisanal drops", parentCategory: "None (Root)", featured: true, displayOrder: 12, productCount: 3 },
];

const categorySchema = z.object({
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  description: z.string().optional().default(""),
  parentCategory: z.string().optional().default("None (Root)"),
  image: z.string().optional().default(""),
  seoTitle: z.string().optional().default(""),
  metaDescription: z.string().optional().default(""),
  seoUrl: z.string().optional().default(""),
  status: z.enum(["active", "draft", "hidden"]).optional().default("active"),
  featured: z.boolean().optional().default(false),
  displayOrder: z.number().optional().default(0),
});

export const GET = withErrorHandling("admin/categories/list", async () => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  await connectDb();
  let items = await CategoryModel.find().sort({ displayOrder: 1, name: 1 }).lean();

  if (items.length === 0) {
    await CategoryModel.insertMany(DEFAULT_CATEGORIES);
    items = await CategoryModel.find().sort({ displayOrder: 1, name: 1 }).lean();
  }

  return NextResponse.json({ items });
});

export const POST = withErrorHandling("admin/categories/create", async (request: Request) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { data, response: bad } = await parseBody(request, categorySchema);
  if (bad) return bad;

  await connectDb();

  // Check duplicate slug
  const existing = await CategoryModel.findOne({ slug: data.slug.toLowerCase() });
  if (existing) {
    return jsonError(409, "duplicate_slug", `Category slug "${data.slug}" already exists.`);
  }

  const created = await CategoryModel.create({
    ...data,
    slug: data.slug.toLowerCase(),
    productCount: 0,
  });

  return NextResponse.json({ item: created }, { status: 201 });
});
