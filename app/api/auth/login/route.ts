import { withApiErrors } from '../../../../lib/api';
import { NextResponse } from "next/server";
import { allowedMutation, makeSession, users } from "../../../../lib/board";
import { appOrigin, equal, labEnabled, localDevelopment } from '../../../../lib/runtime';
async function handlePOST(request: Request) {
  if (!labEnabled()) return Response.json({error:'실습 환경 설정을 확인해주세요.'},{status:503});
  if (!await allowedMutation(request)) return Response.json({ error: "허용된 실습 출처가 아닙니다." }, { status: 403 });
  const form = await request.formData();
  if (!localDevelopment() && !equal(String(form.get('accessKey')??''),process.env.VULNBOARD_LAB_ACCESS_KEY!))
    return Response.json({error:'실습 접근키를 확인해주세요.'},{status:401});
  const user = users.find(user => user.id === form.get("userId"));
  if (!user) return Response.json({ error: "알 수 없는 테스트 계정" }, { status: 400 });
  const response = NextResponse.redirect(new URL("/", appOrigin(request)!), 303);
  response.cookies.set("vb-session", makeSession(user), { httpOnly: true, secure:appOrigin(request)!.startsWith('https:'), sameSite: "strict", path: "/", maxAge: 28800 });
  return response;
}

export const POST = withApiErrors(handlePOST);
