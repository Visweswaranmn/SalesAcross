import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User";
import { Role } from "../types";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  REFRESH_COOKIE_NAME,
  refreshCookieMaxAgeMs,
} from "../utils/jwt";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function refreshCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    // Client and server are on different origins in production, so the
    // refresh cookie must be SameSite=None (requires Secure) to be sent
    // cross-site; local dev keeps Lax since both run on http://localhost.
    sameSite: (isProduction ? "none" : "lax") as "none" | "lax",
    maxAge: refreshCookieMaxAgeMs(),
    path: "/api/auth",
  };
}

function toPublicUser(user: { _id: unknown; name: string; email: string; role: Role }) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password } = req.body ?? {};

  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "name is required and must be at least 2 characters" });
    return;
  }
  if (typeof email !== "string" || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "a valid email is required" });
    return;
  }
  if (typeof password !== "string" || password.length < 8) {
    res.status(400).json({ error: "password is required and must be at least 8 characters" });
    return;
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409).json({ error: "A user with this email already exists" });
    return;
  }

  // Public self-registration never accepts a client-supplied role. The very first
  // admin account bootstraps the system; everyone after that gets the lowest-privilege
  // role and an existing admin can promote them later via PATCH /api/users/:id/role.
  const adminCount = await User.countDocuments({ role: "admin" });
  const role: Role = adminCount === 0 ? "admin" : "sales_executive";

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash, role });

  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email,
  });
  const refreshToken = signRefreshToken({ sub: String(user._id), tokenVersion: user.tokenVersion });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
  res.status(201).json({ accessToken, user: toPublicUser(user) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    res.status(400).json({ error: "email and password are required" });
    return;
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email,
  });
  const refreshToken = signRefreshToken({ sub: String(user._id), tokenVersion: user.tokenVersion });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
  res.status(200).json({ accessToken, user: toPublicUser(user) });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    res.status(401).json({ error: "Missing refresh token" });
    return;
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    res.status(401).json({ error: "Invalid or expired refresh token" });
    return;
  }

  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    res.status(401).json({ error: "Refresh token no longer valid" });
    return;
  }

  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email,
  });
  const refreshToken = signRefreshToken({ sub: String(user._id), tokenVersion: user.tokenVersion });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
  res.status(200).json({ accessToken, user: toPublicUser(user) });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.findByIdAndUpdate(payload.sub, { $inc: { tokenVersion: 1 } });
    } catch {
      // token already invalid/expired - nothing to invalidate
    }
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
  res.status(200).json({ message: "Logged out" });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = await User.findById(req.user.sub);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.status(200).json({ user: toPublicUser(user) });
}
