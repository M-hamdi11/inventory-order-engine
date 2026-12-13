import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import productRouter from "./modules/product/productrouter";
import orderRouter from "./modules/orders/orderroutes";
import { globalerror } from "./middlewares/globalerror";

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Inventory & Order API is running" });
});

app.use("/products", productRouter);
app.use("/orders", orderRouter);

app.use(globalerror);

export default app;