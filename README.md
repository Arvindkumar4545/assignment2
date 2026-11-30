# E-Commerce Backend API

A beginner-friendly full-stack store built for a college assignment. The project includes a protected Express/MongoDB API and a React storefront/admin dashboard. Product search, cart totals, stock checks, order creation, and permissions are handled by the backend—not trusted to the browser.

## What you can do

- Create customer accounts, sign in with a JWT, and view your own profile.
- Browse products and combine name, category, and price filters.
- Add products to a customer-owned cart, change quantities, and see a server-calculated total.
- Place and track orders. Each order keeps a snapshot of the product name and price.
- Manage products and order status through the admin-only dashboard and API.
- Try every required API route with the included Postman collection.

## Technologies

- **Backend:** Node.js, Express 5, MongoDB, Mongoose, JavaScript ES modules
- **Authentication:** bcryptjs password hashing and JSON Web Tokens
- **Frontend:** React, Vite, React Router, Axios, plain CSS
- **API checks:** Node's built-in test runner and Postman

## Project structure

```text
assignment2/
├── backend/
│   ├── config/db.js
│   ├── controllers/        # Request handling and business rules
│   ├── middleware/         # Authentication, admin checks, errors
│   ├── models/             # User, Product, Cart, Order
│   ├── routes/             # The four /api route groups
│   ├── seed.js             # Adds the sample electronics catalog
│   ├── test/routes.test.js # Required endpoint registration check
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/components/
│   ├── src/context/        # Login state
│   ├── src/pages/          # Customer and administrator screens
│   ├── src/services/api.js # Shared Axios client
│   ├── public/images/      # Local sample product illustrations
│   └── package.json
├── postman/
│   └── E-Commerce-Backend-API.postman_collection.json
├── .gitignore
└── package.json
```

## Requirements

- Node.js 20.19+ or 22.12+ (Node.js 25 also works) and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- Postman (optional, for importing the collection)

## Run locally

Open PowerShell in the project folder. Use two terminals so the API and frontend can run together.

### 1. Configure and start MongoDB

For a local MongoDB installation, start the MongoDB service from Windows Services. The sample connection string connects to `127.0.0.1:27017` and creates/uses a database named `ecommerce_assignment`.

For MongoDB Atlas, create a database user, allow your machine's IP in Network Access, and copy the application's connection string. Replace `<username>`, `<password>`, and the database name; URL-encode special characters in the password.

### 2. Configure and start the backend

```powershell
Copy-Item backend\.env.example backend\.env
```

Open `backend\.env` and set `MONGODB_URI` and a private `JWT_SECRET` of at least 32 characters. Keep `.env` local; it is ignored by Git.

```powershell
npm install --prefix backend
npm run dev:backend
```

The API listens at `http://localhost:5000`. Check `http://localhost:5000/api/health` for the database-backed health response.

### Add sample products and images

With MongoDB running and the backend environment configured, seed one sample product for each catalog category:

```powershell
npm run seed --prefix backend
```

This adds headphones, a TV, a mobile phone, a smartwatch, a tablet, a monitor, and a laptop with locally stored illustrations. The seed command is safe to run again: it keeps existing products and only adds missing samples. Product images are served by the frontend and do not depend on third-party image URLs.

### 3. Start the frontend

In another PowerShell terminal:

```powershell
npm install --prefix frontend
npm run dev:frontend
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend uses `http://localhost:5000/api` by default. To use another API URL, copy `frontend\.env.example` to `frontend\.env` and set `VITE_API_URL`.

To create a production frontend build:

```powershell
npm run build:frontend
```

## Create an administrator

Public registration always creates a `customer`; the API ignores any requested role. To grant admin access for a local assignment demo:

1. Register a separate account from the app using the email you want to make an administrator.
2. Open a terminal with the MongoDB Shell (`mongosh`) and connect to the same database configured by `MONGODB_URI`. For the local sample:

   ```powershell
   mongosh "mongodb://127.0.0.1:27017/ecommerce_assignment"
   ```

3. Promote only that account:

   ```javascript
   db.users.updateOne(
     { email: "admin@example.com" },
     { $set: { role: "admin" } }
   )
   ```

4. Sign in again in the browser. The admin dashboard and product/order management links will appear.

Use an account you control and do not expose this database shell to the public internet. There is intentionally no public admin-registration endpoint.

## API reference

All JSON request bodies use `Content-Type: application/json`. Private routes require `Authorization: Bearer <JWT>`. Admin routes require a token for a user whose database role is `admin`.

| Method | Endpoint | Access | Body / query | Success |
|---|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ "name", "email", "password" }` | `201` token and customer |
| POST | `/api/auth/login` | Public | `{ "email", "password" }` | `200` token and user |
| GET | `/api/auth/me` | User | — | `200` current user |
| POST | `/api/products` | Admin | `{ "name", "description", "price", "category", "stock", "imageUrl?" }` | `201` product |
| GET | `/api/products` | Public | Optional `search`, `category`, `minPrice`, `maxPrice` | `200` product list and count |
| GET | `/api/products/:id` | Public | — | `200` product |
| PUT | `/api/products/:id` | Admin | Any product fields to update | `200` updated product |
| DELETE | `/api/products/:id` | Admin | — | `200` deletion confirmation |
| POST | `/api/cart` | User | `{ "productId", "quantity" }` | `200` updated cart |
| GET | `/api/cart` | User | — | `200` cart, item subtotals, and server total |
| PATCH | `/api/cart/:productId` | User | `{ "quantity" }` | `200` updated cart |
| DELETE | `/api/cart/:productId` | User | — | `200` updated cart |
| DELETE | `/api/cart` | User | — | `200` empty cart |
| POST | `/api/orders` | User | No body; uses the signed-in user's cart | `201` order |
| GET | `/api/orders/my-orders` | User | — | `200` this user's orders only |
| GET | `/api/orders/:id` | Owner/Admin | — | `200` order |
| GET | `/api/orders` | Admin | — | `200` all orders |
| PATCH | `/api/orders/:id/status` | Admin | `{ "status": "Pending" }` (or `Processing`, `Shipped`, `Delivered`) | `200` updated order |

Common error statuses are `400` for invalid input or insufficient stock, `401` for missing/invalid authentication, `403` for insufficient permissions, `404` for missing records, and `409` for duplicate account email. Responses contain a JSON `message` explaining the error.

Product filters can be combined, for example:

```text
GET /api/products?search=phone&category=Electronics&minPrice=100&maxPrice=1000
```

## Authentication and data notes

- Passwords are hashed with bcrypt before storage and are not returned by the API.
- Registration never accepts an admin role. Admin permissions are checked against the current database user on each request.
- Cart queries always use the authenticated user's ID.
- The order total and line subtotals are calculated from current database product prices.
- Order items store their product name and price at checkout, so later product edits do not rewrite order history.
- Stock is reduced with a conditional database update (`stock >= requested quantity`). If a later checkout step fails, the API restores any stock already reduced and removes the incomplete order. For multi-server production deployments, use a MongoDB replica set and database transactions.
- Configure `CLIENT_URL` as a comma-separated list when the frontend is hosted on another origin.

## Postman testing

1. Start MongoDB and the backend.
2. Import `postman/E-Commerce-Backend-API.postman_collection.json` in Postman.
3. Update collection variables if needed. Run **Register customer** (or run **Login customer** if that email already exists); login saves the customer token automatically.
4. Promote a separate account using the administrator instructions above, then set `adminEmail` and `adminPassword`. Run **Login admin** to save the admin token.
5. Run the Products requests and save/create a product before testing cart/order flows. Add to cart and place the order before running the product deletion cleanup request.
6. Read each response and expected status; collection scripts check/snapshot important IDs and tokens.

The collection has a request for each of the 18 required method/path combinations, plus separate search/category/price-filter examples. Also verify these negative cases:

| Try this | Expected result |
|---|---|
| Register an email, then register it again | `409` duplicate email |
| Log in with the wrong password | `401` |
| Call `/api/auth/me` without a token | `401` |
| As a customer, call `POST /api/products` | `403` |
| Use a malformed product/order ID | `400` |
| Add or update a cart item with quantity `0`, a negative number, or more than available stock | `400` |
| Place an order with an empty cart | `400` |
| As a second customer, request the first customer's order ID | `403` |
| Update order status to a value outside the four allowed statuses | `400` |

The registration route is tested without the browser too: `npm test --prefix backend` checks that all 18 required endpoints are registered. It does not need a running database.

## Troubleshooting

- **MongoDB connection error:** make sure the local service is running, or check the Atlas URI, database user, and IP allowlist.
- **Missing environment variable:** confirm `backend\.env` exists and contains both `MONGODB_URI` and a 32+ character `JWT_SECRET`.
- **Frontend cannot reach API:** start the backend and confirm `VITE_API_URL` (if set) points to the API URL including `/api`.
- **Admin page is missing:** sign out and back in after promoting the account. Confirm the email in `db.users` has role `admin`.
