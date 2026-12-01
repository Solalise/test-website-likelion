import { currentUser, readPost } from "../../../../lib/board";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await currentUser();
  const result = readPost(user, /^\d+$/.test(id) ? Number(id) : NaN);
  return Response.json(result.status === 200 ? result.post : { error: result.error }, {
    status: result.status, headers: { "Cache-Control": "no-store", "Vary": "Authorization, Cookie" }
  });
}