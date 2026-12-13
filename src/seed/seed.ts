import "dotenv/config";
import mongoose from "mongoose";
import { faker } from "@faker-js/faker";
import { Product } from "../models/product";
import { Order } from "../models/order";
import { orderService } from "../modules/orders/orderservice";


const CATEGORIES = ["phones", "laptops", "accessories", "tablets", "audio"];
const USERS = ["user_1", "user_2", "user_3", "user_4", "user_5"];

const PRODUCTS_COUNT = 60;
const ORDERS_COUNT = 40;

async function seed() {
  await mongoose.connect(process.env.MONGOURI as string);
  console.log("Connected to MongoDB");

  // 1) تنظيف
  await Promise.all([Product.deleteMany({}), Order.deleteMany({})]);

  // 2) تأكد إن الـ indexes اتبنت قبل الإدخال
  await Promise.all([Product.syncIndexes(), Order.syncIndexes()]);

  // 3) منتجات
  const products = Array.from({ length: PRODUCTS_COUNT }, (_, i) => {
    const category = faker.helpers.arrayElement(CATEGORIES);
    return {
      sku: `${category.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
      name: faker.commerce.productName(),
      category,
      price: Number(faker.commerce.price({ min: 5, max: 2000 })),
      stock: faker.number.int({ min: 5, max: 100 }),
      isActive: true,
    };
  });

  // منتج مخزونه 10 بالظبط لاختبار التزامن (50 طلب => 10 ينجحوا)
  products.push({
    sku: "TEST-CONCURRENCY",
    name: "Concurrency Test Item",
    category: "accessories",
    price: 99,
    stock: 10,
    isActive: true,
  });

  await Product.insertMany(products);
  console.log(`Inserted ${products.length} products`);

  // 4) طلبات عبر الـ service (Transaction حقيقية)
  const skus = products
    .filter((p) => p.sku !== "TEST-CONCURRENCY")
    .map((p) => p.sku);

  let created = 0;
  for (let i = 0; i < ORDERS_COUNT; i++) {
    const itemsCount = faker.number.int({ min: 1, max: 4 });
    const picked = faker.helpers.arrayElements(skus, itemsCount);

    try {
      const order = await orderService.create({
        userId: faker.helpers.arrayElement(USERS),
        items: picked.map((sku) => ({
          sku,
          quantity: faker.number.int({ min: 1, max: 3 }),
        })),
      });

      // نوزّع الحالات عشان الفلترة تبان
      const status = faker.helpers.arrayElement([
        "pending",
        "pending",
        "confirmed",
        "shipped",
      ]);
      if (status !== "pending") {
        await Order.updateOne({ _id: order._id }, { $set: { status } });
      }
      created++;
    } catch (err: any) {
      console.warn(`Order ${i} skipped: ${err.message}`);
    }
  }
  console.log(`Created ${created} orders`);

  // 5) إلغاء كام طلب عن طريق الـ service (يرجّع المخزون)
  const toCancel = await Order.find({ status: "pending" }).limit(5).lean();
  for (const o of toCancel) {
    await orderService.cancel(String(o._id));
  }
  console.log(`Cancelled ${toCancel.length} orders`);

  await mongoose.disconnect();
  console.log("Seed done");
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});