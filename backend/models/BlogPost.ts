import { Schema, type Types } from "mongoose";
import { ImageSchema, SLUG_REGEX, type Image } from "@backend/models/common";
import { attachSlugSync, SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { CONTENT_STATUSES, type ContentStatus } from "@backend/models/Collection";
import { getModel } from "@backend/models/registry";

export const COMMENT_STATUSES = ["pending", "approved", "rejected"] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export interface BlogComment {
  authorName: string;
  email?: string;
  user?: Types.ObjectId;
  body: string;
  status: CommentStatus;
  createdAt: Date;
}

/** Journal articles (CLAUDE.md §3.8). Comments are embedded — moderated volume stays bounded. */
export interface BlogPost {
  title: string;
  slug: string;
  excerpt?: string;
  content?: string; // rich HTML from the admin editor
  featuredImage?: Image;
  author: {
    user?: Types.ObjectId;
    name: string;
    bio?: string;
    avatar?: string;
  };
  tags: string[];
  comments: BlogComment[];
  status: ContentStatus;
  publishedAt?: Date;
  seo: SeoAeoGeo;
  deletedAt: Date | null; // soft delete (CLAUDE.md §5)
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<BlogComment>(
  {
    authorName: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    body: { type: String, required: true, trim: true },
    status: { type: String, enum: COMMENT_STATUSES, default: "pending" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const BlogPostSchema = new Schema<BlogPost>(
  {
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: SLUG_REGEX,
      index: true,
    },
    excerpt: { type: String, trim: true },
    content: { type: String },
    featuredImage: { type: ImageSchema },
    author: {
      user: { type: Schema.Types.ObjectId, ref: "User" },
      name: { type: String, required: true, trim: true },
      bio: { type: String, trim: true },
      avatar: { type: String, trim: true },
    },
  },
  { timestamps: true },
);

BlogPostSchema.add({
  tags: { type: [String], default: [], index: true },
  comments: { type: [CommentSchema], default: [] },
  status: { type: String, enum: CONTENT_STATUSES, default: "draft", index: true },
  publishedAt: { type: Date },
  seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  deletedAt: { type: Date, default: null, index: true },
});

attachSlugSync(BlogPostSchema);

BlogPostSchema.index({ status: 1, deletedAt: 1, publishedAt: -1 });
BlogPostSchema.index(
  { title: "text", excerpt: "text", content: "text" },
  { weights: { title: 10, excerpt: 4, content: 1 } },
);

export const BlogPostModel = getModel<BlogPost>("BlogPost", BlogPostSchema);
