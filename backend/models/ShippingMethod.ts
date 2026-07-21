import { Schema } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/** Admin-configured shipping options (Settings → Shipping zones/rates). */
export interface ShippingMethod {
  name: string; // e.g. "Standard", "Express"
  description?: string;
  ratePaise: number;
  /** Order subtotal at/above which this method becomes free; null = never. */
  freeAbovePaise: number | null;
  zone: {
    countries: string[];
    /** Empty array = every state in the listed countries. */
    states: string[];
  };
  etaDaysMin?: number;
  etaDaysMax?: number;
  active: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const ShippingMethodSchema = new Schema<ShippingMethod>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    ratePaise: { type: Number, required: true, validate: intValidator, min: 0 },
    freeAbovePaise: { type: Number, validate: intValidator, min: 0, default: null },
    zone: {
      countries: { type: [String], default: ["IN"] },
      states: { type: [String], default: [] },
    },
    etaDaysMin: { type: Number, validate: intValidator, min: 0 },
    etaDaysMax: { type: Number, validate: intValidator, min: 0 },
    active: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, validate: intValidator },
  },
  { timestamps: true },
);

export const ShippingMethodModel = getModel<ShippingMethod>("ShippingMethod", ShippingMethodSchema);
