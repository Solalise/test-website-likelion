import { withApiErrors } from '../../../lib/api';
import { currentUser } from "../../../lib/board";

export const dynamic = "force-dynamic";

async function handleGET() {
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

export const GET = withApiErrors(handleGET);
