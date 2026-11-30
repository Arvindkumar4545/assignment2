import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

async function getPopulatedCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart) return { items: [], totalAmount: 0 };

  const items = cart.items
    .filter((item) => item.product)
    .map((item) => ({
      product: item.product,
      quantity: item.quantity,
      subtotal: item.product.price * item.quantity,
    }));
  return { id: cart.id, items, totalAmount: items.reduce((total, item) => total + item.subtotal, 0) };
}

export async function getCart(request, response) {
  return response.json({ cart: await getPopulatedCart(request.user.id) });
}

export async function addToCart(request, response) {
  const { productId, quantity } = request.body;
  if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
    return response.status(400).json({ message: "Provide a valid productId and a positive whole-number quantity." });
  }
  const product = await Product.findById(productId);
  if (!product) return response.status(404).json({ message: "Product not found." });

  const cart = await Cart.findOne({ user: request.user.id }) ?? new Cart({ user: request.user.id, items: [] });
  const item = cart.items.find((entry) => entry.product.toString() === productId);
  const newQuantity = (item?.quantity ?? 0) + quantity;
  if (newQuantity > product.stock) {
    return response.status(400).json({ message: `Only ${product.stock} item(s) are currently in stock.` });
  }
  if (item) item.quantity = newQuantity;
  else cart.items.push({ product: productId, quantity });
  await cart.save();
  return response.status(200).json({ message: "Cart updated.", cart: await getPopulatedCart(request.user.id) });
}

export async function updateCartItem(request, response) {
  const { productId } = request.params;
  const { quantity } = request.body;
  if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
    return response.status(400).json({ message: "Provide a valid product ID and a positive whole-number quantity." });
  }
  const [cart, product] = await Promise.all([
    Cart.findOne({ user: request.user.id }),
    Product.findById(productId),
  ]);
  if (!product) return response.status(404).json({ message: "Product not found." });
  if (!cart || !cart.items.some((item) => item.product.toString() === productId)) {
    return response.status(404).json({ message: "This product is not in your cart." });
  }
  if (quantity > product.stock) return response.status(400).json({ message: `Only ${product.stock} item(s) are currently in stock.` });

  cart.items.find((item) => item.product.toString() === productId).quantity = quantity;
  await cart.save();
  return response.json({ message: "Cart quantity updated.", cart: await getPopulatedCart(request.user.id) });
}

export async function removeCartItem(request, response) {
  if (!mongoose.isValidObjectId(request.params.productId)) return response.status(400).json({ message: "Invalid product ID." });
  const cart = await Cart.findOne({ user: request.user.id });
  if (!cart) return response.status(404).json({ message: "Cart is empty." });
  cart.items = cart.items.filter((item) => item.product.toString() !== request.params.productId);
  await cart.save();
  return response.json({ message: "Cart item removed.", cart: await getPopulatedCart(request.user.id) });
}

export async function clearCart(request, response) {
  await Cart.findOneAndUpdate({ user: request.user.id }, { $set: { items: [] } });
  return response.json({ message: "Cart cleared.", cart: { items: [], totalAmount: 0 } });
}
