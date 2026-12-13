import { Request, Response, NextFunction } from "express";
import { orderService } from "./orderservice";


// POST /orders
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.create(req.body);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// GET /orders?status=&userId=&sku=&from=&to=&limit=&cursor=
export const listOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await orderService.list(req.query as any);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

// GET /orders/:id
export const getOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.getById(req.params.id as string);
    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// PATCH /orders/:id/cancel
export const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.cancel(req.params.id as string);
    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};