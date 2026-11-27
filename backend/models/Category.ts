import { Schema } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface Category {
  name: string;
  slug: string;
  description?: string;
  parentCategory?: string;
  image?: string;
  seoTitle?: string;
  metaDescription?: string;
  seoUrl?: string;
  status: "active" | "draft" | "hidden";
  featured: boolean;
  displayOrder: number;
  productCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<Category>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, default: "" },
    parentCategory: { type: String, trim: true, default: "None (Root)" },
    image: { type: String, trim: true, default: "" },
    seoTitle: { type: String, trim: true, default: "" },
    metaDescription: { type: String, trim: true, default: "" },
    seoUrl: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["active", "draft", "hidden"], default: "active", index: true },
    featured: { type: Boolean, default: false, index: true },
    displayOrder: { type: Number, default: 0 },
    productCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CategoryModel = getModel<Category>("Category", CategorySchema);
