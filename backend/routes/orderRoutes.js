import { Router } from "express";
import {
  getAllOrders,
  getMyOrders,
  getOrder,
  placeOrder,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";

const router = Router();

router.use(requireAuth);
router.post("/", placeOrder);
router.get("/my-orders", getMyOrders);
router.get("/", requireAdmin, getAllOrders);
router.get("/:id", getOrder);
router.patch("/:id/status", requireAdmin, updateOrderStatus);

export default router;
