import { Schema } from "mongoose";
import { AddressSchema, type Address } from "@/models/common";
import { getModel } from "@/models/registry";

export const USER_ROLES = ["customer", "support", "manager", "owner"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  name: string;
  email: string;
  /** Absent for OAuth-only accounts; never selected by default. */
  passwordHash?: string;
  role: UserRole;
  phone?: string;
  image?: string;
  birthday?: Date; // powers the loyalty birthday perk
  emailVerifiedAt?: Date;
  marketingOptIn: boolean;
  /** Admin-managed customer segment tags (e.g. "vip", "salon-partner"). */
  segments: string[];
  /** Deactivated users cannot sign in (admin-user management). */
  active: boolean;
  addresses: Address[];
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<User>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: USER_ROLES, default: "customer", index: true },
    phone: { type: String, trim: true },
    image: { type: String, trim: true },
    birthday: { type: Date },
  },
  { timestamps: true },
);

UserSchema.add({
  emailVerifiedAt: { type: Date },
  marketingOptIn: { type: Boolean, default: false },
  segments: { type: [String], default: [], index: true },
  active: { type: Boolean, default: true },
  addresses: {
    type: [AddressSchema],
    default: [],
    validate: {
      validator: (v: unknown[]) => v.length <= 10,
      message: "A maximum of 10 saved addresses is supported",
    },
  },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
});

export const UserModel = getModel<User>("User", UserSchema);
