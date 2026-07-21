import { cache } from "react";
import { connectDb } from "@backend/lib/db";
import { toProductCard, type ProductCardData } from "@/lib/catalog";
import {
  BlogPostModel,
  ConcernModel,
  FaqModel,
  IngredientModel,
  ProductModel,
} from "@backend/models";

/**
 * Storefront search (CLAUDE.md §3.9) on native MongoDB text indexes
 * (products, journal, FAQs) plus prefix matching for the small
 * ingredient/concern collections. Swap path to Atlas Search / Meilisearch:
 * reimplement this module's two functions — callers depend only on them.
 */

export interface SearchResults {
  query: string;
  products: ProductCardData[];
  posts: { title: string; slug: string; excerpt?: string }[];
  ingredients: { name: string; slug: string }[];
  concerns: { title: string; slug: string }[];
  faqs: { question: string; answer: string; category: string }[];
  total: number;
}

const EMPTY: Omit<SearchResults, "query"> = {
  products: [],
  posts: [],
  ingredients: [],
  concerns: [],
  faqs: [],
  total: 0,
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const searchStore = cache(async (rawQuery: string, limit = 8): Promise<SearchResults> => {
  const query = rawQuery.trim().slice(0, 80);
  if (query.length < 2) return { query, ...EMPTY };

  await connectDb();
  const text = { $text: { $search: query } };
  const score = { score: { $meta: "textScore" } };
  // Any query word may prefix-match (small collections: ingredients/concerns).
  const words = query.split(/\s+/).filter((w) => w.length >= 2).map(escapeRegex);
  const prefix = new RegExp(`\\b(${words.join("|") || escapeRegex(query)})`, "i");

  const [products, posts, ingredients, concerns, faqs] = await Promise.all([
    ProductModel.find({ ...text, status: "active", deletedAt: null }, score)
      .sort(score)
      .limit(limit)
      .select(
        "name slug format shortDescription images variants ratingAvg ratingCount minPricePaise",
      )
      .lean(),
    BlogPostModel.find({ ...text, status: "published", deletedAt: null }, score)
      .sort(score)
      .limit(limit)
      .select("title slug excerpt")
      .lean(),
    IngredientModel.find({
      status: "published",
      $or: [{ name: prefix }, { botanicalName: prefix }],
    })
      .limit(limit)
      .select("name slug")
      .lean(),
    ConcernModel.find({ status: "published", title: prefix })
      .limit(limit)
      .select("title slug")
      .lean(),
    FaqModel.find({ ...text, status: "published" }, score)
      .sort(score)
      .limit(limit)
      .select("question answer category")
      .lean(),
  ]);

  const results = {
    products: products.map(toProductCard),
    posts: posts.map((p) => ({ title: p.title, slug: p.slug, excerpt: p.excerpt })),
    ingredients: ingredients.map((i) => ({ name: i.name, slug: i.slug })),
    concerns: concerns.map((c) => ({ title: c.title, slug: c.slug })),
    faqs: faqs.map((f) => ({ question: f.question, answer: f.answer, category: f.category })),
  };
  return {
    query,
    ...results,
    total:
      results.products.length +
      results.posts.length +
      results.ingredients.length +
      results.concerns.length +
      results.faqs.length,
  };
});
