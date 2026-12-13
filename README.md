# Inventory & Order Management Engine

Backend API for an inventory and order system built with **Node.js, Express, TypeScript and Mongoose**.
Orders are created with **MongoDB ACID transactions**: stock is decremented atomically for every item, and everything is rolled back if any item is out of stock.

## Links

- **Live API:** https://YOUR-APP.vercel.app
- **API Documentation (Postman):** https://documenter.getpostman.com/view/XXXX
- **Postman Collection file:** [`docs/postman_collection.json`](docs/postman_collection.json)

## Features

- Atomic multi-item order creation using `session.withTransaction()` (automatic retry on `TransientTransactionError`)
- Concurrency safety: conditional atomic update `{ sku, stock: { $gte: qty } }` + `$inc`, so stock never goes negative
- Order cancellation that restores stock inside a transaction (cannot restore twice)
- Compound indexes on SKU, category, price and order status
- Cursor-based pagination with filtering
- Request validation with Zod
- Centralized error handling
- Seed script with realistic test data

## Tech Stack

Node.js, Express, TypeScript, Mongoose, MongoDB Atlas (replica set), Zod, Faker, tsx

## Project Structure

```
src/
  common/rebosatories/   base + product + order repositories
  common/types/          shared types
  config/db/             database connection
  middlewares/           validate, error handler
  models/                Product, Order schemas and indexes
  modules/product/       controller, service, router, validation
  modules/order/         controller, service, router, validation
  seed/seed.ts           database seed script
  app.ts                 express app
  server.ts              local server entry
api/index.ts             Vercel serverless entry
```

## Getting Started

### Requirements

- Node.js 18+
- MongoDB **replica set** (transactions do not work on a standalone MongoDB). MongoDB Atlas free tier (M0) works out of the box.

### Installation

```bash
git clone https://github.com/USERNAME/task-2-inventory-order-engine.git
cd task-2-inventory-order-engine
npm install
```

### Environment variables

Copy `.env.example` to `.env` and fill it in:

```
PORT=3000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/inventory?retryWrites=true&w=majority
```

### Replica set options

- **Atlas (recommended):** create a free cluster, add a database user, allow your IP in Network Access, and paste the connection string in `MONGO_URI`.
- **Local:**
  ```bash
  mongod --replSet rs0 --dbpath <path> --port 27017
  mongosh --eval "rs.initiate()"
  ```
  then use `MONGO_URI=mongodb://127.0.0.1:27017/inventory?replicaSet=rs0`

### Run

```bash
npm run seed    # fill the database with test data
npm run dev     # start in development mode
npm run build   # compile TypeScript
```

## API Endpoints

### Products

| Method | Endpoint | Description |
|---|---|---|
| POST | `/products` | Create a product |
| GET | `/products` | List products (filters + cursor pagination) |
| GET | `/products/:id` | Get one product |
| PATCH | `/products/:id` | Update name, category, price, isActive |
| PATCH | `/products/:id/restock` | Add stock atomically |
| DELETE | `/products/:id` | Soft delete (isActive = false) |

Query params for `GET /products`: `category`, `sku` (prefix), `minPrice`, `maxPrice`, `limit` (1-100), `cursor`

### Orders

| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders` | Create an order (atomic transaction) |
| GET | `/orders` | List orders (filters + cursor pagination) |
| GET | `/orders/:id` | Get one order |
| PATCH | `/orders/:id/cancel` | Cancel an order and restore stock |

Query params for `GET /orders`: `status`, `userId`, `sku`, `from`, `to`, `limit` (1-100), `cursor`

### Create order example

```http
POST /orders
Content-Type: application/json
```
```json
{
  "userId": "user_1",
  "items": [
    { "sku": "PHO-001", "quantity": 2 },
    { "sku": "TEST-CONCURRENCY", "quantity": 1 }
  ]
}
```

Prices and names are read from the database, never from the request.

### Responses

Success:
```json
{ "success": true, "data": { } }
```

Paginated list:
```json
{ "success": true, "items": [], "nextCursor": "…", "hasMore": true }
```

Errors:

| Status | Meaning |
|---|---|
| 400 | Validation failed |
| 404 | Product or order not found |
| 409 | Insufficient stock, or order cannot be cancelled |
| 500 | Internal server error |

Insufficient stock example (409):
```json
{
  "success": false,
  "message": "Insufficient stock for SKU TEST-CONCURRENCY",
  "data": { "sku": "TEST-CONCURRENCY", "requested": 5, "available": 2 }
}
```

## How the transaction works

1. Duplicate SKUs in the request are merged and sorted to reduce write conflicts.
2. A session and transaction are started.
3. For each item: `findOneAndUpdate({ sku, stock: { $gte: qty }, isActive: true }, { $inc: { stock: -qty } })`.
4. If any item fails, an `AppError` is thrown and the whole transaction is aborted (no stock is deducted, no order is created).
5. Otherwise the order is created in the same session and committed.

## Indexes

**Product**
- `{ sku: 1 }` unique
- `{ category: 1, sku: 1 }`
- `{ category: 1, price: 1 }`

**Order**
- `{ status: 1, createdAt: -1, _id: -1 }`
- `{ userId: 1, status: 1 }`
- `{ "items.sku": 1 }`

## Pagination

Cursor-based pagination.
- Products: cursor is the last `_id`.
- Orders: cursor is `createdAtMillis_id` (the `_id` acts as a tie-breaker).

The API fetches `limit + 1` documents to compute `hasMore` without a count query.

## Notes

Authentication is out of scope for this milestone; `userId` is passed in the request body.

## Deployment

Deployed on Vercel as a serverless function (`api/index.ts`). Set the `MONGO_URI` environment variable in the Vercel project settings, and allow `0.0.0.0/0` in Atlas Network Access.