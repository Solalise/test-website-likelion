import { withApiErrors } from '../../../../lib/api';
import { appOrigin } from '../../../../lib/runtime';
import { currentUser, readPost, allowedMutation } from "../../../../lib/board";
import { db, findPost } from "../../../../lib/database";
export const dynamic = "force-dynamic";
async function handleGET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await currentUser();
  const result = await readPost(user, /^\d+$/.test(id) ? Number(id) : NaN);
  return Response.json(result.status === 200 ? result.post : { error: result.error }, {
    status: result.status, headers: { "Cache-Control": "no-store", "Vary": "Authorization, Cookie" }
  });
}

async function handlePOST(request: Request, context: {params: Promise<{id:string}>}) {
 if(!await allowedMutation(request)) return Response.json({error:'출처 오류'},{status:403});
 const user=await currentUser();
 if(!user) return Response.json({error:'로그인이 필요합니다.'},{status:401});
 const {id}=await context.params, post=await findPost(Number(id));
 if(!post) return Response.json({error:'게시글이 없습니다.'},{status:404});
 // 조회의 의도적 IDOR와 별개로, 변경은 항상 작성자만 허용한다.
 if(post.ownerId!==user.id) return Response.json({error:'작성자만 변경할 수 있습니다.'},{status:403});
 const f=await request.formData();
 if(f.get('action')==='delete') {
  await db.batch([
   {sql:'DELETE FROM comments WHERE postId=$1',args:[post.id]},
   {sql:'DELETE FROM posts WHERE id=$1',args:[post.id]}
  ]);
 } else if(f.get('action')==='update') {
  const title=String(f.get('title')??'').trim(), content=String(f.get('content')??'').trim();
  if(!title||!content||title.length>150||content.length>10000) return Response.json({error:'제목과 본문을 확인해주세요.'},{status:400});
  await db.prepare('UPDATE posts SET title=$1,content=$2,visibility=$3 WHERE id=$4').run(title,content,f.get('visibility')==='private'?'private':'public',post.id);
 } else return Response.json({error:'알 수 없는 작업입니다.'},{status:400});
 return Response.redirect(new URL('/my',appOrigin(request)!),303);
}

export const GET = withApiErrors(handleGET);

export const POST = withApiErrors(handlePOST);
