import { connectDb } from "@backend/lib/db";
import { CounterModel } from "@backend/models/Counter";

/** Human-facing sequential order numbers: OJ-2026-000042 (atomic counter). */
export async function nextOrderNumber(now = new Date()): Promise<string> {
  await connectDb();
  const year = now.getFullYear();
  const counter = await CounterModel.findOneAndUpdate(
    { key: `order-${year}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return `OJ-${year}-${String(counter.seq).padStart(6, "0")}`;
}
