import {
  Model,
  HydratedDocument,
  Types,
  ClientSession,
  QueryFilter,
  UpdateQuery,
} from "mongoose";
import { QueryOptions, CursorPage } from "../types/types";

export abstract class base_rebo<T> {
  protected constructor(protected readonly model: Model<T>) {}

  // ---------- Create ----------
  async create(
    data: Partial<T>,
    session?: ClientSession
  ): Promise<HydratedDocument<T>> {
    const [doc] = await this.model.create([data as any], { session });
    return doc as unknown as HydratedDocument<T>;
  }

  async createMany(
    data: Partial<T>[],
    session?: ClientSession
  ): Promise<HydratedDocument<T>[]> {
    const docs = await this.model.create(data as any[], { session });
    return docs as unknown as HydratedDocument<T>[];
  }

  // ---------- Read ----------
  async findById(id: string | Types.ObjectId, options: QueryOptions = {}) {
    return this.model
      .findById(id)
      .select(options.select ?? "")
      .session(options.session ?? null)
      .lean(options.lean ?? false);
  }

  async findOne(filter: QueryFilter<T>, options: QueryOptions = {}) {
    return this.model
      .findOne(filter)
      .select(options.select ?? "")
      .session(options.session ?? null)
      .lean(options.lean ?? false);
  }

  async find(filter: QueryFilter<T> = {}, options: QueryOptions = {}) {
    return this.model
      .find(filter)
      .select(options.select ?? "")
      .sort(options.sort ?? {})
      .session(options.session ?? null)
      .lean(options.lean ?? false);
  }

  async exists(filter: QueryFilter<T>) {
    return this.model.exists(filter);
  }

  async count(filter: QueryFilter<T> = {}) {
    return this.model.countDocuments(filter);
  }

  // ---------- Update ----------
  async updateOne(
    filter: QueryFilter<T>,
    update: UpdateQuery<T>,
    session?: ClientSession
  ) {
    return this.model.updateOne(filter, update, { session });
  }

  async findOneAndUpdate(
    filter: QueryFilter<T>,
    update: UpdateQuery<T>,
    session?: ClientSession
  ) {
    return this.model.findOneAndUpdate(filter, update, {
      new: true,
      session,
    });
  }

  // ---------- Delete ----------
  async deleteOne(filter: QueryFilter<T>, session?: ClientSession) {
    return this.model.deleteOne(filter, { session });
  }

  // ---------- Cursor Pagination ----------
  async paginate(
    filter: QueryFilter<T> = {},
    limit = 10,
    cursor?: string
  ): Promise<CursorPage<T>> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);

    const query: any = { ...filter };
    if (cursor) {
      query._id = { $lt: new Types.ObjectId(cursor) };
    }

    const docs = await this.model
      .find(query)
      .sort({ _id: -1 })
      .limit(safeLimit + 1)
      .lean();

    const hasMore = docs.length > safeLimit;
    const items = (hasMore ? docs.slice(0, safeLimit) : docs) as unknown as T[];
    const last = items[items.length - 1] as any;

    return {
      items,
      hasMore,
      nextCursor: hasMore && last ? String(last._id) : null,
    };
  }
}