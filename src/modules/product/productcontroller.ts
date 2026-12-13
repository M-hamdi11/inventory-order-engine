import { Request, Response, NextFunction } from "express";
import { productService } from "./productservice";

// POST /products
export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// GET /products?category=&minPrice=&maxPrice=&sku=&limit=&cursor=
export const listProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await productService.list(req.query as any);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

// GET /products/:id
export const getProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.getById(req.params.id as string);
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// PATCH /products/:id
export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.update(req.params.id as string, req.body);
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// PATCH /products/:id/restock
export const restockProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.restock(req.params.id as string, req.body.quantity);
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// DELETE /products/:id (soft delete)
export const deactivateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.deactivate(req.params.id as string);
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};