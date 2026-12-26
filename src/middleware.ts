import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/session";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/assets",
  "/attendance",
  "/tickets",
  "/fees",
  "/students",
  "/alerts",
  "/chatbot",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip API auth routes — always public
  if (pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifyToken(token) : null;

  // Already logged in and hitting /login → send to dashboard
  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Protect app routes
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  if (isProtected && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};