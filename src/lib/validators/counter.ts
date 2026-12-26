import { z } from "zod";

export const counterSchema = z.object({
  _id: z.string().trim().min(1, "Counter name is required"),
  seq: z.number().int().nonnegative(),
});

export type CounterInput = z.infer<typeof counterSchema>;
