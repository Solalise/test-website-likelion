import { currentUser } from "../../../lib/board";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  const headers = {
    "Cache-Control": "no-store",
    Vary: "Authorization, Cookie",
  };

  if (!user) {
    return Response.json(
      { error: "로그인이 필요합니다." },
      { status: 401, headers },
    );
  }

  const { id, name, role } = user;
  return Response.json({ id, name, role }, { headers });
}
