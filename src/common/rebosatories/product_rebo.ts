import { Product, IProduct } from "../../models/product";
import { base_rebo } from "./base_rebo";
import { ClientSession } from "mongoose";

export class ProductRepository extends base_rebo<IProduct> {
  constructor() {
    super(Product);
  }

  // خصم ذري: الشرط والخصم في أمر واحد
  async decrementStock(sku: string, qty: number, session: ClientSession) {
    const res = await this.model.updateOne(
      { sku, stock: { $gte: qty }, isActive: true },
      { $inc: { stock: -qty } },
      { session }
    );
    return res.modifiedCount === 1;
  }

  // إرجاع المخزون (للـ cancel)
  async incrementStock(sku: string, qty: number, session: ClientSession) {
    return this.model.updateOne({ sku }, { $inc: { stock: qty } }, { session });
  }

  async findBySku(sku: string) {
    return this.model.findOne({ sku: sku.toUpperCase() }).lean();
  }

  // pagination بفلترة: category + نطاق سعر + بحث بالـ SKU
  async list(
    filters: {
      category?: string;
      minPrice?: number;
      maxPrice?: number;
      sku?: string;
      isActive?: boolean;
    },
    limit?: number,
    cursor?: string
  ) {
    const query: any = {};

    if (filters.category) query.category = filters.category.toLowerCase();
    if (filters.isActive !== undefined) query.isActive = filters.isActive;

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.price = {};
      if (filters.minPrice !== undefined) query.price.$gte = filters.minPrice;
      if (filters.maxPrice !== undefined) query.price.$lte = filters.maxPrice;
    }

    // بحث prefix على الـ SKU (بيستخدم الـ index)
    if (filters.sku) {
      const escaped = filters.sku.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.sku = { $regex: `^${escaped}` };
    }

    return this.paginate(query, limit, cursor);
  }
}