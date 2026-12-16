import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDatabase } from "./config/db.js";
import Product from "./models/Product.js";

const sampleProducts = [
  {
    name: "Studio Wireless Headphones",
    description: "Comfortable over-ear headphones with clear sound for music, calls, and study sessions.",
    price: 89.99,
    category: "Headphones",
    stock: 24,
    imageUrl: "/images/headphones.svg",
  },
  {
    name: "Vista 4K Smart TV",
    description: "A crisp 4K screen with smart streaming features for movies, shows, and games.",
    price: 449.99,
    category: "TV",
    stock: 12,
    imageUrl: "/images/tv.svg",
  },
  {
    name: "Everyday 5G Mobile",
    description: "A fast, pocket-friendly smartphone with a bright display and all-day battery life.",
    price: 599.99,
    category: "Mobile",
    stock: 30,
    imageUrl: "/images/mobile.svg",
  },
  {
    name: "Pulse Smartwatch",
    description: "Track daily activity, check notifications, and keep an eye on your routine.",
    price: 179.99,
    category: "Smartwatch",
    stock: 20,
    imageUrl: "/images/smartwatch.svg",
  },
  {
    name: "Go Tablet 11",
    description: "A lightweight tablet for reading, video calls, browsing, and entertainment on the go.",
    price: 329.99,
    category: "Tablet",
    stock: 16,
    imageUrl: "/images/tablet.svg",
  },
  {
    name: "WorkView 27 Monitor",
    description: "A spacious, sharp monitor that makes work, study, and creative projects easier to see.",
    price: 279.99,
    category: "Monitor",
    stock: 14,
    imageUrl: "/images/monitor.svg",
  },
  {
    name: "Everyday Pro Laptop",
    description: "A portable laptop for everyday study, office tasks, browsing, and video meetings.",
    price: 899.99,
    category: "Laptop",
    stock: 10,
    imageUrl: "/images/laptop.svg",
  },
];

export async function seedSampleProducts() {
  if (process.env.SEED_DATABASE === "false") {
    console.log("Database seeding skipped (SEED_DATABASE=false).");
    return { skipped: true, addedCount: 0 };
  }

  let addedCount = 0;
  for (const product of sampleProducts) {
    const result = await Product.updateOne(
      { name: product.name, category: product.category },
      { $setOnInsert: product },
      { upsert: true, runValidators: true },
    );
    if (result.upsertedCount) addedCount += 1;
  }

  console.log(`Sample catalog ready. Added ${addedCount} new product(s); existing products were kept.`);
  return { skipped: false, addedCount };
}

const isCliRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCliRun) {
  if (process.env.SEED_DATABASE === "false") {
    console.log("Database seeding skipped (SEED_DATABASE=false).");
  } else {
    try {
      await connectDatabase();
      await seedSampleProducts();
    } catch (error) {
      console.error("Could not load sample products:", error.message);
      process.exitCode = 1;
    } finally {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  }
}
