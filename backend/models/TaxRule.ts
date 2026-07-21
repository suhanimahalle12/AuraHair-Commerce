import { Schema } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/**
 * Tax rules — rates in basis points (18% GST = 1800 bps) so tax math stays in
 * integers end-to-end (CLAUDE.md §8: never float arithmetic on currency).
 */
export interface TaxRule {
  name: string; // e.g. "GST 18%"
  rateBps: number;
  country: string;
  /** Empty = applies to the whole country. */
  state: string;
  priority: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TaxRuleSchema = new Schema<TaxRule>(
  {
    name: { type: String, required: true, trim: true },
    rateBps: { type: Number, required: true, validate: intValidator, min: 0, max: 10_000 },
    country: { type: String, default: "IN", trim: true },
    state: { type: String, trim: true, default: "" },
    priority: { type: Number, default: 0, validate: intValidator },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const TaxRuleModel = getModel<TaxRule>("TaxRule", TaxRuleSchema);
