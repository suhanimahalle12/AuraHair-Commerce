import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { PAYMENT_PROVIDERS, type PaymentProviderName } from "@backend/models/Order";
import { getModel } from "@backend/models/registry";

export const PAYMENT_STATUSES = [
  "created",
  "authorized",
  "captured",
  "failed",
  "refunded",
  "partially_refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface PaymentRefund {
  providerRefundId?: string;
  amountPaise: number;
  reason?: string;
  at: Date;
  by?: Types.ObjectId;
}

export interface Payment {
  order: Types.ObjectId;
  provider: PaymentProviderName;
  providerOrderId?: string;
  providerPaymentId?: string;
  providerSignature?: string;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  method?: string; // upi / card / netbanking / cod ...
  /**
   * Webhook idempotency ledger (CLAUDE.md §8): a webhook event id is pushed
   * here atomically before processing; retried deliveries are no-ops.
   */
  processedWebhookEventIds: string[];
  refunds: PaymentRefund[];
  createdAt: Date;
  updatedAt: Date;
}

const RefundSchema = new Schema<PaymentRefund>(
  {
    providerRefundId: { type: String, trim: true },
    amountPaise: { type: Number, required: true, validate: intValidator, min: 0 },
    reason: { type: String, trim: true },
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { _id: false },
);

const PaymentSchema = new Schema<Payment>(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    provider: { type: String, enum: PAYMENT_PROVIDERS, required: true },
    providerOrderId: { type: String, trim: true, index: true },
    providerPaymentId: { type: String, trim: true },
    providerSignature: { type: String, trim: true },
    amountPaise: { type: Number, required: true, validate: intValidator, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: "created", index: true },
    method: { type: String, trim: true },
    processedWebhookEventIds: { type: [String], default: [] },
    refunds: { type: [RefundSchema], default: [] },
  },
  { timestamps: true },
);

PaymentSchema.index({ providerPaymentId: 1 }, { unique: true, sparse: true });

export const PaymentModel = getModel<Payment>("Payment", PaymentSchema);
