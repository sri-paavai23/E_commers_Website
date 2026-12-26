import { Schema, model, models, type ClientSession, type Model } from "mongoose";

export interface CounterDocument {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<CounterDocument>(
  {
    _id: {
      type: String,
      required: true,
      trim: true,
    },
    seq: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  {
    versionKey: false,
  }
);

export const Counter: Model<CounterDocument> =
  (models.Counter as Model<CounterDocument> | undefined) ??
  model<CounterDocument>("Counter", counterSchema);

/**
 * Atomically increments the named sequence counter (optionally inside a transaction session)
 * and returns a formatted order number (e.g. ORD-0001).
 */
export async function getNextOrderNumber(
  counterName = "order",
  session?: ClientSession
): Promise<string> {
  const updated = await Counter.findByIdAndUpdate(
    counterName,
    { $inc: { seq: 1 } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      ...(session ? { session } : {}),
    }
  ).lean();

  const sequence = updated?.seq ?? 1;
  return `ORD-${String(sequence).padStart(4, "0")}`;
}
