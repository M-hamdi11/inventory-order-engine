import { Schema, model, InferSchemaType } from "mongoose";

const productSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, lowercase: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 }, // min:0 حماية إضافية من المخزون السالب
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// فلترة بالـ category + ترتيب/بحث بالـ sku
productSchema.index({ category: 1, sku: 1 });
// فلترة بالـ category + نطاق سعر
productSchema.index({ category: 1, price: 1 });

export type IProduct = InferSchemaType<typeof productSchema>;
export const Product = model("Product", productSchema);