import { Schema } from "mongoose";

/**
 * Shared validation primitives used across all models — keep in one place.
 *
 * NOTE ON TYPING CONVENTION (applies to every model): schemas are explicitly
 * typed via `new Schema<T>(...)` with a hand-written interface, NOT
 * InferSchemaType. Automatic schema type inference OOMs the TypeScript
 * checker at this project's schema complexity — see DECISIONS.md (Phase 0).
 */

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Validator for integer money (paise) and integer count fields.
 *  Tolerates null — several fields use `default: null` to mean "not set". */
export const intValidator = {
  validator: (v: number | null) => v === null || Number.isSafeInteger(v),
  message: "{PATH} must be an integer (money is stored as paise, never floats)",
};

/** Postal address — embedded in User.addresses and snapshotted onto Orders. */
export interface Address {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export const AddressSchema = new Schema<Address>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, default: "IN" },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

/** Image with SEO-editable alt text (CLAUDE.md §7: per-image editable alt). */
export interface Image {
  url: string;
  alt: string;
  order: number;
}

export const ImageSchema = new Schema<Image>(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0, validate: intValidator },
  },
  { _id: false },
);
