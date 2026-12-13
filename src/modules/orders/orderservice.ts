import mongoose from "mongoose";
import { ProductRepository } from "../../common/rebosatories/product_rebo";
import { OrderRepository} from "../../common/rebosatories/order_rebo";
import { AppError } from "../../services/errorhandler";
import { OrderFilters } from "../../common/types/types";


export interface OrderItemInput {
  sku: string;
  quantity: number;
}

export interface CreateOrderInput {
  userId: string;
  items: OrderItemInput[];
}

export class OrderService {
  private readonly productRepo = new ProductRepository();
  private readonly orderRepo = new OrderRepository();

  // ============ إنشاء طلب ذري ============
  async create(input: CreateOrderInput) {
    // دمج الـ SKUs المكررة (A×2 و A×3 => A×5)
    const merged = new Map<string, number>();
    for (const item of input.items) {
      const sku = item.sku.trim().toUpperCase();
      merged.set(sku, (merged.get(sku) ?? 0) + item.quantity);
    }

    // ترتيب بالـ SKU لتقليل write conflicts
    const lines = [...merged.entries()].sort(([a], [b]) => a.localeCompare(b));

    const session = await mongoose.startSession();
    let createdOrder: any;

    try {
      await session.withTransaction(
        async () => {
          const orderItems: any[] = [];
          let totalAmount = 0;

          for (const [sku, quantity] of lines) {
            // خصم ذري: الشرط والخصم في أمر واحد
            const product: any = await this.productRepo.findOneAndUpdate(
              { sku, stock: { $gte: quantity }, isActive: true } as any,
              { $inc: { stock: -quantity } },
              session
            );

            if (!product) {
              const current: any = await this.productRepo.findOne(
                { sku } as any,
                { session, lean: true }
              );
              if (!current || !current.isActive) {
                throw new AppError(`Product ${sku} not found`, 404);
              }
              throw new AppError(`Insufficient stock for SKU ${sku}`, 409, {
                sku,
                requested: quantity,
                available: current.stock,
              });
            }

            orderItems.push({
              productId: product._id,
              sku: product.sku,
              name: product.name,
              unitPrice: product.price,
              quantity,
            });
            totalAmount += product.price * quantity;
          }

          createdOrder = await this.orderRepo.createOrder(
            {
              userId: input.userId,
              items: orderItems,
              totalAmount,
              status: "pending",
            } as any,
            session
          );
        },
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
        }
      );
    } finally {
      await session.endSession();
    }

    return createdOrder;
  }

  // ============ إلغاء طلب وإرجاع المخزون ============
  async cancel(id: string) {
    const session = await mongoose.startSession();
    let result: any;

    try {
      await session.withTransaction(async () => {
        const order: any = await this.orderRepo.markCancelled(id, session);

        if (!order) {
          const existing: any = await this.orderRepo.getById(id, session);
          if (!existing) throw new AppError("Order not found", 404);
          throw new AppError(
            `Order cannot be cancelled (status: ${existing.status})`,
            409
          );
        }

        for (const item of order.items) {
          await this.productRepo.updateOne(
            { _id: item.productId } as any,
            { $inc: { stock: item.quantity } },
            session
          );
        }

        result = await this.orderRepo.getById(id, session);
      });
    } finally {
      await session.endSession();
    }

    return result;
  }

  // ============ قراءة ============
  async getById(id: string) {
    const order = await this.orderRepo.getById(id);
    if (!order) throw new AppError("Order not found", 404);
    return order;
  }

  async list(input: OrderFilters & { limit?: number; cursor?: string }) {
    const { limit, cursor, ...filters } = input;
    return this.orderRepo.list(filters, limit, cursor);
  }
}

export const orderService = new OrderService();