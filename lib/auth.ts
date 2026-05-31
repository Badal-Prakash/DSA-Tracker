import "server-only";

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import connectDatabase from "@/lib/db";
import { User } from "@/models/User";
import { AuthUser } from "@/types";

export const AUTH_COOKIE_NAME = "dsa_tracker_auth";

type AuthTokenPayload = {
  userId: string;
};

function getJwtSecret() {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("Please define the JWT_SECRET environment variable inside .env.local");
  }

  return jwtSecret;
}

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyAuthToken(token: string) {
  try {
    return jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
  } catch {
    return null;
  }
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}

export function serializeUser(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  role?: string;
}): AuthUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role === "admin" ? "admin" : "user",
  };
}

export async function getCurrentUserFromCookieStore() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const payload = verifyAuthToken(token);

  if (!payload?.userId) {
    return null;
  }

  await connectDatabase();

  const user = await User.findById(payload.userId).select("name email role");

  if (!user) {
    return null;
  }

  return serializeUser(user);
}

export async function requireAuthenticatedUser() {
  const user = await getCurrentUserFromCookieStore();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function getAuthenticatedUserFromRequest(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const payload = verifyAuthToken(token);

  if (!payload?.userId) {
    return null;
  }

  await connectDatabase();

  const user = await User.findById(payload.userId).select("name email role");

  if (!user) {
    return null;
  }

  return serializeUser(user);
}
