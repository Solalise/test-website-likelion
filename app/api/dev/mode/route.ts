import { NextResponse } from "next/server";
import { currentUser, getMode, isDev, localMutation, setMode } from "../../../../lib/board";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!isDev()) return Response.json({ error: "개발 환경 전용" }, { status: 403 });
  if (!await currentUser()) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  return Response.json({ mode: getMode() }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
  if (!await localMutation(request)) return Response.json({ error: "로컬 개발 전용" }, { status: 403 });
  if (!await currentUser()) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const form = await request.formData();
  const mode = form.get("mode");
  if (mode !== "vulnerable" && mode !== "fixed") return Response.json({ error: "잘못된 모드" }, { status: 400 });
  setMode(mode);
  return NextResponse.redirect(new URL("/", request.url), 303);
}