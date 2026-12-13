import { ClientSession, Model, UpdateQuery } from "mongoose";

export type Session = ClientSession | undefined;

export interface QueryOptions {
  session?: ClientSession;
  select?: string;
  sort?: Record<string, 1 | -1>;
  lean?: boolean;
}

export interface PageOptions {
  limit?: number;
  cursor?: string;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export type Filter<T> = Parameters<Model<T>["find"]>[0];
export type Update<T> = UpdateQuery<T>;

export interface CreateProductInput {
  sku: string;
  name: string;
  category: string;
  price: number;
  stock?: number;
}

export interface UpdateProductInput {
  name?: string;
  category?: string;
  price?: number;
  isActive?: boolean;
}

export interface ListProductsInput {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sku?: string;
  limit?: number;
  cursor?: string;
}

export interface OrderFilters {
  status?: string;
  userId?: string;
  sku?: string;
  from?: Date;
  to?: Date;
}

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];


export interface OrderItemInput {
  sku: string;
  quantity: number;
}

export interface CreateOrderInput {
  userId: string;
  items: OrderItemInput[];
}