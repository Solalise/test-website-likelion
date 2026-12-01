import { withApiErrors } from '../../../../lib/api';
import { appOrigin } from '../../../../lib/runtime';
import { NextResponse } from "next/server";
import { currentUser, getMode, allowedMutation, setMode } from "../../../../lib/board";
import { labEnabled } from '../../../../lib/runtime';
export const dynamic = "force-dynamic";
async function handleGET() {
  if (!labEnabled()) return Response.json({ error: "실습 환경 전용" }, { status: 403 });
  if (!await currentUser()) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  return Response.json({ mode: await getMode() }, { headers: { "Cache-Control": "no-store" } });
}
async function handlePOST(request: Request) {
  if (!await allowedMutation(request)) return Response.json({ error: "허용된 실습 출처가 아닙니다." }, { status: 403 });
  if (!await currentUser()) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const form = await request.formData();
  const mode = form.get("mode");
  if (mode !== "vulnerable" && mode !== "fixed") return Response.json({ error: "잘못된 모드" }, { status: 400 });
  await setMode(mode);
  return NextResponse.redirect(new URL("/", appOrigin(request)!), 303);
}

export const GET = withApiErrors(handleGET);

export const POST = withApiErrors(handlePOST);
