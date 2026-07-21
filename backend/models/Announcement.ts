import { Schema } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/** Rotating announcement-bar messages (admin-editable, CLAUDE.md §3 Global). */
export interface Announcement {
  message: string;
  href?: string;
  startsAt: Date | null;
  endsAt: Date | null;
  order: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AnnouncementSchema = new Schema<Announcement>(
  {
    message: { type: String, required: true, trim: true },
    href: { type: String, trim: true },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    order: { type: Number, default: 0, validate: intValidator },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const AnnouncementModel = getModel<Announcement>("Announcement", AnnouncementSchema);
