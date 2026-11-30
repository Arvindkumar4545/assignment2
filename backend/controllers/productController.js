import mongoose from "mongoose";
import Product from "../models/Product.js";

function parseNonNegativeNumber(value) {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function getProductFields(body) {
  const allowedFields = ["name", "description", "price", "category", "stock", "imageUrl"];
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "A JSON object with product fields is required." };
  }
  const unknownFields = Object.keys(body).filter((field) => !allowedFields.includes(field));
  if (unknownFields.length) return { error: `Unknown product field(s): ${unknownFields.join(", ")}.` };

  const fields = Object.fromEntries(Object.entries(body).filter(([field]) => allowedFields.includes(field)));
  if (Object.keys(fields).length === 0) return { error: "At least one product field is required." };
  return { fields };
}

export async function listProducts(request, response) {
  const minPrice = parseNonNegativeNumber(request.query.minPrice);
  const maxPrice = parseNonNegativeNumber(request.query.maxPrice);
  if (minPrice === null || maxPrice === null || (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)) {
    return response.status(400).json({ message: "Price filters must be non-negative numbers, with minPrice no greater than maxPrice." });
  }

  const filter = {};
  if (request.query.search) {
    const search = String(request.query.search).trim();
    if (search.length > 100) return response.status(400).json({ message: "Search text must be 100 characters or fewer." });
    filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  }
  if (request.query.category) filter.category = String(request.query.category).trim();
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const products = await Product.find(filter).sort({ createdAt: -1 });
  return response.json({ count: products.length, products });
}

export async function getProduct(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ message: "Invalid product ID." });
  const product = await Product.findById(request.params.id);
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ product });
}

export async function createProduct(request, response) {
  const input = getProductFields(request.body);
  if (input.error) return response.status(400).json({ message: input.error });
  const product = await Product.create(input.fields);
  return response.status(201).json({ product });
}

export async function updateProduct(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ message: "Invalid product ID." });
  const input = getProductFields(request.body);
  if (input.error) return response.status(400).json({ message: input.error });
  const product = await Product.findByIdAndUpdate(request.params.id, input.fields, {
    new: true,
    runValidators: true,
  });
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ product });
}

export async function deleteProduct(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ message: "Invalid product ID." });
  const product = await Product.findByIdAndDelete(request.params.id);
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ message: "Product deleted successfully.", product });
}
