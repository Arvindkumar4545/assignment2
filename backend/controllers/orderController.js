import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

export async function placeOrder(request, response) {
  const cart = await Cart.findOne({ user: request.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) return response.status(400).json({ message: "Your cart is empty." });

  const orderItems = [];
  for (const item of cart.items) {
    if (!item.product) return response.status(400).json({ message: "A product in your cart no longer exists." });
    if (item.quantity > item.product.stock) {
      return response.status(400).json({ message: `${item.product.name} does not have enough stock.` });
    }
    const subtotal = item.product.price * item.quantity;
    orderItems.push({
      product: item.product.id,
      productName: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      subtotal,
    });
  }

  const reducedStock = [];
  let order;
  try {
    for (const item of cart.items) {
      const product = await Product.findOneAndUpdate(
        { _id: item.product.id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true },
      );
      if (!product) throw new Error(`Not enough stock remains for ${item.product.name}.`);
      reducedStock.push({ productId: product.id, quantity: item.quantity });
    }

    order = await Order.create({
      user: request.user.id,
      items: orderItems,
      totalAmount: orderItems.reduce((total, item) => total + item.subtotal, 0),
      status: "Pending",
    });
    await Cart.findOneAndUpdate({ user: request.user.id }, { $set: { items: [] } });
  } catch (error) {
    if (order) await Order.findByIdAndDelete(order.id);
    for (const item of reducedStock) {
      await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
    }
    if (error.message.startsWith("Not enough stock remains")) {
      return response.status(400).json({ message: error.message });
    }
    throw error;
  }

  return response.status(201).json({ message: "Order placed successfully.", order });
}

export async function getMyOrders(request, response) {
  const orders = await Order.find({ user: request.user.id }).sort({ createdAt: -1 });
  return response.json({ count: orders.length, orders });
}

export async function getAllOrders(request, response) {
  const orders = await Order.find().populate("user", "name email").sort({ createdAt: -1 });
  return response.json({ count: orders.length, orders });
}

export async function getOrder(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ message: "Invalid order ID." });
  const order = await Order.findById(request.params.id);
  if (!order) return response.status(404).json({ message: "Order not found." });
  if (order.user.toString() !== request.user.id && request.user.role !== "admin") {
    return response.status(403).json({ message: "You can only view your own orders." });
  }
  return response.json({ order });
}

export async function updateOrderStatus(request, response) {
  const validStatuses = ["Pending", "Processing", "Shipped", "Delivered"];
  if (!validStatuses.includes(request.body.status)) {
    return response.status(400).json({ message: `Status must be one of: ${validStatuses.join(", ")}.` });
  }
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ message: "Invalid order ID." });

  const order = await Order.findByIdAndUpdate(
    request.params.id,
    { status: request.body.status },
    { new: true, runValidators: true },
  );
  if (!order) return response.status(404).json({ message: "Order not found." });
  return response.json({ message: "Order status updated.", order });
}
