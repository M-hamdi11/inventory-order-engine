import { Schema, model, InferSchemaType } from "mongoose";
import { ORDER_STATUSES } from "../common/types/types";

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 }, // snapshot وقت الشراء
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    userId: { type: String, required: true }, // مفيش User model في المهمة، فنخزنه كـ string/id
    items: {
      type: [orderItemSchema],
      validate: (v: unknown[]) => v.length > 0,
    },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: "pending" },
  },
  { timestamps: true }
);

// قائمة الطلبات حسب الحالة، الأحدث الأول (وده كمان بيخدم الـ cursor pagination)
orderSchema.index({ status: 1, createdAt: -1 });
// طلبات مستخدم معين حسب الحالة
orderSchema.index({ userId: 1, status: 1 });
// بحث بالـ sku داخل الطلبات (اختياري)
orderSchema.index({ "items.sku": 1 });

export type IOrder = InferSchemaType<typeof orderSchema>;
export const Order = model("Order", orderSchema);