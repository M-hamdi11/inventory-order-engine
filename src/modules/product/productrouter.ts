import { Router } from "express";
import { validate } from "../../middlewares/validate";
import {
  createProductSchema,
  updateProductSchema,
  restockSchema,
  listProductsSchema,
  idParamSchema,
} from "./product.validation";
import {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  restockProduct,
  deactivateProduct,
} from "./productcontroller";

const router = Router();

// POST /products
router.post("/", validate({ body: createProductSchema }), createProduct);

// GET /products?category=&minPrice=&maxPrice=&sku=&limit=&cursor=
router.get("/", validate({ query: listProductsSchema }), listProducts);

// GET /products/:id
router.get("/:id", validate({ params: idParamSchema }), getProduct);

// PATCH /products/:id
router.patch(
  "/:id",
  validate({ params: idParamSchema, body: updateProductSchema }),
  updateProduct
);

// PATCH /products/:id/restock
router.patch(
  "/:id/restock",
  validate({ params: idParamSchema, body: restockSchema }),
  restockProduct
);

// DELETE /products/:id (soft delete)
router.delete("/:id", validate({ params: idParamSchema }), deactivateProduct);

export default router;