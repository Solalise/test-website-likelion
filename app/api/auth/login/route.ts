import { NextResponse } from "next/server";
import { localMutation, makeSession, users } from "../../../../lib/board";
export async function POST(request: Request) {
  if (!await localMutation(request)) return Response.json({ error: "로컬 개발 전용" }, { status: 403 });
  const form = await request.formData();
  const user = users.find(user => user.id === form.get("userId"));
  if (!user) return Response.json({ error: "알 수 없는 테스트 계정" }, { status: 400 });
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set("vb-session", makeSession(user), { httpOnly: true, sameSite: "strict", path: "/", maxAge: 28800 });
  return response;
}