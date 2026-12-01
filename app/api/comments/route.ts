import { withApiErrors } from '../../../lib/api';
import { appOrigin } from '../../../lib/runtime';
import { currentUser, allowedMutation, readPost } from '../../../lib/board';
import { db } from '../../../lib/database';
async function handlePOST(request: Request) {
 if (!await allowedMutation(request)) return Response.json({error:'출처 오류'},{status:403});
 const user=await currentUser();
 const f=await request.formData(), postId=Number(f.get('postId')), content=String(f.get('content')??'').trim();
 const access=await readPost(user,postId);
 if (access.status!==200) return Response.json({error:access.error},{status:access.status});
 if (!content || content.length>4000) return Response.json({error:'댓글은 1~4000자입니다.'},{status:400});
 const result=await db.prepare('INSERT INTO comments(postId,ownerId,content) VALUES($1,$2,$3) RETURNING id').run(postId,user!.id,content);
 if (request.headers.get('accept')?.includes('application/json')) return Response.json({id:Number(result.lastInsertRowid)},{status:201});
 return Response.redirect(new URL('/posts/'+postId,appOrigin(request)!),303);
}

export const POST = withApiErrors(handlePOST);
