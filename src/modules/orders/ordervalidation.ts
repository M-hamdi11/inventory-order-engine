import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "invalid id");

export const createOrderSchema = z.object({
  userId: z.string().trim().min(1, "userId is required"),
  items: z
    .array(
      z.object({
        sku: z.string().trim().min(1, "sku is required"),
        quantity: z.number().int().min(1, "quantity must be >= 1"),
      })
    )
    .min(1, "at least one item is required")
    .max(50, "too many items"),
});

export const listOrdersSchema = z.object({
  status: z.enum(["pending", "confirmed", "shipped", "cancelled"]).optional(),
  userId: z.string().trim().min(1).optional(),
  sku: z.string().trim().min(1).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  // الشكل: createdAtMillis_objectId
  cursor: z
    .string()
    .regex(/^\d+_[a-f\d]{24}$/i, "invalid cursor")
    .optional(),
});

export const orderIdParamSchema = z.object({ id: objectId });