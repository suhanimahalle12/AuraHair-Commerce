import { Schema } from "mongoose";
import { AddressSchema, type Address } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

export const USER_ROLES = ["client", "admin"] as const;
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
  gender?: string;
  emailVerifiedAt?: Date;
  marketingOptIn: boolean;
  notificationPreferences?: {
    orderUpdates: boolean;
    promotionalEmails: boolean;
    smsNotifications: boolean;
    newsletter: boolean;
  };
  segments: string[];
  /** Deactivated users cannot sign in (admin-user management). */
  active: boolean;
  addresses: Address[];
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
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
    role: { type: String, enum: USER_ROLES, default: "client", index: true },
    phone: { type: String, trim: true },
    image: { type: String, trim: true },
    birthday: { type: Date },
    gender: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

UserSchema.add({
  emailVerifiedAt: { type: Date },
  marketingOptIn: { type: Boolean, default: false },
  notificationPreferences: {
    orderUpdates: { type: Boolean, default: true },
    promotionalEmails: { type: Boolean, default: true },
    smsNotifications: { type: Boolean, default: true },
    newsletter: { type: Boolean, default: true },
  },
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
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, select: false },
});

export const UserModel = getModel<User>("User", UserSchema);
