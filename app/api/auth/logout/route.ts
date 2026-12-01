import { withApiErrors } from '../../../../lib/api';
import { NextResponse } from "next/server";
import { allowedMutation } from "../../../../lib/board";
import { appOrigin } from '../../../../lib/runtime';
async function handlePOST(request: Request) {
  if (!await allowedMutation(request)) return Response.json({ error: "허용된 실습 출처가 아닙니다." }, { status: 403 });
  const response = NextResponse.redirect(new URL("/login", appOrigin(request)!), 303);
  response.cookies.set("vb-session", "", { httpOnly: true, secure:appOrigin(request)!.startsWith('https:'), sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}

export const POST = withApiErrors(handlePOST);
