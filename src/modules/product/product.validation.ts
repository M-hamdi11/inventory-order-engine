import { z } from "zod";

export const createProductSchema = z.object({
  sku: z.string().trim().min(1, "sku is required"),
  name: z.string().trim().min(1, "name is required"),
  category: z.string().trim().min(1, "category is required"),
  price: z.number().min(0, "price must be >= 0"),
  stock: z.number().int().min(0).optional(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  price: z.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const restockSchema = z.object({
  quantity: z.number().int().positive("quantity must be > 0"),
});

// query params بتوصل كنصوص، فبنستخدم coerce
export const listProductsSchema = z.object({
  category: z.string().trim().optional(),
  sku: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "invalid cursor")
    .optional(),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "invalid id"),
});