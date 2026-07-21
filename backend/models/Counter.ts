import { Schema } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/** Atomic sequence source (order numbers). Infra collection — see DECISIONS.md. */
export interface Counter {
  key: string;
  seq: number;
}

const CounterSchema = new Schema<Counter>({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, required: true, default: 0, validate: intValidator },
});

export const CounterModel = getModel<Counter>("Counter", CounterSchema);
