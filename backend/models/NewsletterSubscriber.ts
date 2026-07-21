import { Schema } from "mongoose";
import { getModel } from "@backend/models/registry";

/** Newsletter capture (footer + homepage band). One considered email a month. */
export interface NewsletterSubscriber {
  email: string;
  /** Where the signup happened: footer | homepage | checkout ... */
  source: string;
  unsubscribedAt: Date | null;
  createdAt: Date;
}

const NewsletterSubscriberSchema = new Schema<NewsletterSubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: "footer", trim: true },
    unsubscribedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const NewsletterSubscriberModel = getModel<NewsletterSubscriber>(
  "NewsletterSubscriber",
  NewsletterSubscriberSchema,
);
