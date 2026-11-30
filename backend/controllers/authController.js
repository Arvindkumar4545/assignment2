import jwt from "jsonwebtoken";
import User from "../models/User.js";

function createToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
}

export async function register(request, response) {
  const { name, email, password } = request.body;
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
    return response.status(400).json({ message: "Name, email, and password are required." });
  }
  if (password.length < 8) {
    return response.status(400).json({ message: "Password must contain at least 8 characters." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return response.status(409).json({ message: "An account with this email already exists." });
  }

  const user = await User.create({ name, email: normalizedEmail, password, role: "customer" });
  return response.status(201).json({
    token: createToken(user.id),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}

export async function login(request, response) {
  const { email, password } = request.body;
  if (typeof email !== "string" || typeof password !== "string") {
    return response.status(400).json({ message: "Email and password are required." });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return response.status(401).json({ message: "Email or password is incorrect." });
  }

  return response.json({
    token: createToken(user.id),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}

export function getCurrentUser(request, response) {
  return response.json({ user: request.user });
}
