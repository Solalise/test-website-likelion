import { NextResponse } from "next/server";
import { localMutation } from "../../../../lib/board";
export async function POST(request: Request) {
  if (!await localMutation(request)) return Response.json({ error: "로컬 개발 전용" }, { status: 403 });
  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  response.cookies.set("vb-session", "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}