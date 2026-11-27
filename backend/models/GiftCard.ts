import { Schema } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface GiftCardRedemption {
  orderNumber: string;
  amountPaise: number;
  redeemedAt: Date;
}

export interface GiftCard {
  code: string;
  initialValuePaise: number;
  remainingBalancePaise: number;
  recipientName: string;
  recipientEmail: string;
  senderName?: string;
  message?: string;
  expiryDate: Date;
  status: "active" | "redeemed" | "expired" | "disabled";
  redemptions: GiftCardRedemption[];
  createdAt: Date;
  updatedAt: Date;
}

const GiftCardSchema = new Schema<GiftCard>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    initialValuePaise: { type: Number, required: true },
    remainingBalancePaise: { type: Number, required: true },
    recipientName: { type: String, required: true, trim: true },
    recipientEmail: { type: String, required: true, lowercase: true, trim: true },
    senderName: { type: String, trim: true, default: "OJAS Atelier" },
    message: { type: String, trim: true, default: "" },
    expiryDate: { type: Date, required: true },
    status: { type: String, enum: ["active", "redeemed", "expired", "disabled"], default: "active", index: true },
    redemptions: [
      {
        orderNumber: { type: String, required: true },
        amountPaise: { type: Number, required: true },
        redeemedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const GiftCardModel = getModel<GiftCard>("GiftCard", GiftCardSchema);
