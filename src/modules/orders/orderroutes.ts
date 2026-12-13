import { Router } from "express";
import { validate } from "../../middlewares/validate";

import { createOrder, listOrders, getOrder, cancelOrder } from "./ordercontroller";
import { createOrderSchema, listOrdersSchema, orderIdParamSchema } from "./ordervalidation";

const router = Router();

router.post("/", validate({ body: createOrderSchema }), createOrder);
router.get("/", validate({ query: listOrdersSchema}), listOrders);
router.get("/:id", validate({ params: orderIdParamSchema }), getOrder);
router.patch("/:id/cancel", validate({ params: orderIdParamSchema }), cancelOrder);

export default router;