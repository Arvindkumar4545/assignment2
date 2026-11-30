import test from "node:test";
import assert from "node:assert/strict";
import authRoutes from "../routes/authRoutes.js";
import cartRoutes from "../routes/cartRoutes.js";
import orderRoutes from "../routes/orderRoutes.js";
import productRoutes from "../routes/productRoutes.js";

const routeGroups = [
  ["/api/auth", authRoutes],
  ["/api/products", productRoutes],
  ["/api/cart", cartRoutes],
  ["/api/orders", orderRoutes],
];

const registeredRoutes = routeGroups.flatMap(([prefix, router]) =>
  router.stack
    .filter((layer) => layer.route)
    .flatMap((layer) =>
      Object.keys(layer.route.methods).map((method) => `${method.toUpperCase()} ${prefix}${layer.route.path === "/" ? "" : layer.route.path}`),
    ),
);

test("all 18 required API endpoints are registered", () => {
  const expectedRoutes = [
    "POST /api/auth/register",
    "POST /api/auth/login",
    "GET /api/auth/me",
    "POST /api/products",
    "GET /api/products",
    "GET /api/products/:id",
    "PUT /api/products/:id",
    "DELETE /api/products/:id",
    "POST /api/cart",
    "GET /api/cart",
    "PATCH /api/cart/:productId",
    "DELETE /api/cart/:productId",
    "DELETE /api/cart",
    "POST /api/orders",
    "GET /api/orders/my-orders",
    "GET /api/orders/:id",
    "GET /api/orders",
    "PATCH /api/orders/:id/status",
  ];

  assert.equal(registeredRoutes.length, 18);
  assert.deepEqual([...registeredRoutes].sort(), [...expectedRoutes].sort());
});
