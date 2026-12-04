import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const defaultEmail = (process.env.FORGE_USER_EMAIL || "mikiyas@forge.local").toLowerCase().trim();
    const defaultPassword =
      process.env.FORGE_USER_PASSWORD ||
      process.env.FORGE_INITIAL_PASSWORD ||
      "forge2026";
    const defaultName = process.env.FORGE_USER_NAME || "Mikiyas";

    let user = await prisma.user.findUnique({ where: { email } });

    // Auto-provision single user on first login if matching env credentials
    if (!user && email === defaultEmail && password === defaultPassword) {
      user = await prisma.user.create({
        data: {
          email: defaultEmail,
          name: defaultName,
          passwordHash: hashPassword(defaultPassword),
        },
      });
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = await createSessionToken(user.id, user.email, user.name);
    const res = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed. Check database connection." }, { status: 500 });
  }
}
