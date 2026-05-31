import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  serializeUser,
  signAuthToken,
} from "@/lib/auth";
import { User } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    await connectDatabase();

    const body = await request.json();
    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 },
      );
    }

    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const token = signAuthToken({ userId: user._id.toString() });
    const response = NextResponse.json({ user: serializeUser(user) });

    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return response;
  } catch (error) {
    console.error("Error logging in user:", error);
    return NextResponse.json(
      { error: "Failed to log in." },
      { status: 500 },
    );
  }
}
