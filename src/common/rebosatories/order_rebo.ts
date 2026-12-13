import { ClientSession, Types } from "mongoose";
import { Order, IOrder } from "../../models/order";
import { base_rebo } from "./base_rebo";
import { CursorPage, OrderFilters } from "../types/types";

export class OrderRepository extends base_rebo<IOrder> {
  constructor() {
    super(Order as any);
  }

  // إنشاء طلب داخل Transaction
  async createOrder(data: Partial<IOrder>, session: ClientSession) {
    return this.create(data, session);
  }

  // جلب طلب بالـ id (مع إمكانية session)
  async getById(id: string, session?: ClientSession) {
    return this.model
      .findById(id)
      .session(session ?? null)
      .lean();
  }

  /**
   * إلغاء ذري: بنغيّر الحالة لـ cancelled فقط لو مش cancelled أصلًا.
   * لو رجع null يبقى الطلب اتلغى قبل كده (أو مش موجود)،
   * وده اللي بيمنع إرجاع المخزون مرتين.
   */
  async markCancelled(id: string, session: ClientSession) {
    return this.model
      .findOneAndUpdate(
        { _id: id, status: { $nin: ["cancelled", "shipped"] } },
        { $set: { status: "cancelled" } },
        { new: false, session }
      )
      .lean();
  }

  /**
   * قائمة الطلبات: cursor pagination + فلترة.
   * الترتيب بـ (createdAt, _id) تنازلي، وده بيطابق الـ index { status: 1, createdAt: -1 }.
   * الـ cursor بيبقى مركّب: "createdAtMillis_id" عشان نتفادى التكرار لو طلبين ليهم نفس الـ createdAt.
   */
  async list(
    filters: OrderFilters,
    limit = 10,
    cursor?: string
  ): Promise<CursorPage<IOrder>> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const query: any = {};

    if (filters.status) query.status = filters.status;
    if (filters.userId) query.userId = filters.userId;
    if (filters.sku) query["items.sku"] = filters.sku.toUpperCase();

    if (filters.from || filters.to) {
      query.createdAt = {};
      if (filters.from) query.createdAt.$gte = filters.from;
      if (filters.to) query.createdAt.$lte = filters.to;
    }

    if (cursor) {
      const [ms, id] = cursor.split("_");
      const date = new Date(Number(ms));
      const oid = new Types.ObjectId(id);

      // "أقدم من آخر عنصر": createdAt أصغر، أو نفس الوقت و _id أصغر
      const cursorCond = {
        $or: [
          { createdAt: { $lt: date } },
          { createdAt: date, _id: { $lt: oid } },
        ],
      };
      query.$and = [...(query.$and ?? []), cursorCond];
    }

    const docs = await this.model
      .find(query)
      .sort({ createdAt: -1, _id: -1 })
      .limit(safeLimit + 1)
      .lean();

    const hasMore = docs.length > safeLimit;
    const items = (hasMore ? docs.slice(0, safeLimit) : docs) as unknown as IOrder[];
    const last = items[items.length - 1] as any;

    return {
      items,
      hasMore,
      nextCursor:
        hasMore && last
          ? `${new Date(last.createdAt).getTime()}_${String(last._id)}`
          : null,
    };
  }
}