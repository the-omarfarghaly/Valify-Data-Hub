import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";

/** Better Auth's routes (Google sign-in start, callback, session, sign-out). */
export const dynamic = "force-dynamic";

function notSetUp() {
  return NextResponse.json({ error: "Sign-in is not set up" }, { status: 503 });
}

export async function GET(request: Request) {
  const auth = getAuth();
  return auth ? toNextJsHandler(auth).GET(request) : notSetUp();
}

export async function POST(request: Request) {
  const auth = getAuth();
  return auth ? toNextJsHandler(auth).POST(request) : notSetUp();
}
