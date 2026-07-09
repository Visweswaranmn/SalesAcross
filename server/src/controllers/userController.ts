import { Request, Response } from "express";
import { Types } from "mongoose";
import { User } from "../models/User";
import { ROLES, Role } from "../types";

export async function listUsers(_req: Request, res: Response): Promise<void> {
  const users = await User.find().select("name email role").sort({ name: 1 });
  res.status(200).json({ items: users });
}

export async function updateUserRole(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  const { role } = req.body ?? {};
  if (typeof role !== "string" || !ROLES.includes(role as Role)) {
    res.status(400).json({ error: `role must be one of: ${ROLES.join(", ")}` });
    return;
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.role === "admin" && role !== "admin") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount <= 1) {
      res.status(409).json({ error: "Cannot demote the last remaining admin" });
      return;
    }
  }

  user.role = role as Role;
  await user.save();

  res.status(200).json({ user: { id: String(user._id), name: user.name, email: user.email, role: user.role } });
}
