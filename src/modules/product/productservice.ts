import { ProductRepository } from "../../common/rebosatories/product_rebo";
import { CreateProductInput, ListProductsInput, UpdateProductInput } from "../../common/types/types";
import { AppError } from "../../services/errorhandler";

export class ProductService {
  private readonly repo = new ProductRepository();

  async create(input: CreateProductInput) {
    const exists = await this.repo.exists({ sku: input.sku.toUpperCase() });
    if (exists) {
      throw new AppError(`SKU ${input.sku.toUpperCase()} already exists`, 409);
    }
    return this.repo.create(input as any);
  }

  async getById(id: string) {
    const product = await this.repo.findById(id, { lean: true });
    if (!product) throw new AppError("Product not found", 404);
    return product;
  }

  async getBySku(sku: string) {
    const product = await this.repo.findBySku(sku);
    if (!product) throw new AppError("Product not found", 404);
    return product;
  }

  async list(input: ListProductsInput) {
    const { limit, cursor, ...filters } = input;
    return this.repo.list({ ...filters, isActive: true }, limit, cursor);
  }

  async update(id: string, input: UpdateProductInput) {
    const updated = await this.repo.findOneAndUpdate({ _id: id } as any, { $set: input });
    if (!updated) throw new AppError("Product not found", 404);
    return updated;
  }

  // إضافة مخزون (Restock) بشكل ذري
  async restock(id: string, qty: number) {
    if (qty <= 0) throw new AppError("Quantity must be greater than 0", 400);
    const updated = await this.repo.findOneAndUpdate(
      { _id: id } as any,
      { $inc: { stock: qty } }
    );
    if (!updated) throw new AppError("Product not found", 404);
    return updated;
  }

  // حذف ناعم (Soft delete): مش بنمسح عشان الطلبات القديمة
  async deactivate(id: string) {
    const updated = await this.repo.findOneAndUpdate(
      { _id: id } as any,
      { $set: { isActive: false } }
    );
    if (!updated) throw new AppError("Product not found", 404);
    return updated;
  }
}

export const productService = new ProductService();