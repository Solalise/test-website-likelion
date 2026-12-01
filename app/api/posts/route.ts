import { withApiErrors } from '../../../lib/api';
import { appOrigin } from '../../../lib/runtime';
import { currentUser, getMode, allowedMutation } from '../../../lib/board';
import { allPosts, databaseConfigured, DatabaseUnavailable, db } from '../../../lib/database';
async function handleGET(request: Request) {
 const user = await currentUser();
 if (!user) return Response.json({error:'로그인이 필요합니다.'},{status:401});
 const q = new URL(request.url).searchParams.get('q') ?? '';
 if (q.length > 300) return Response.json({error:'검색어가 너무 깁니다.'},{status:400});
 if(!databaseConfigured()) return Response.json({posts:(await allPosts()).filter(p=>p.visibility==='public'&&p.title.includes(q)),readOnly:true});
 try {
  // 교육용 SQL injection: 취약 모드에서는 검색 문자열이 실제 SQL 문법으로 해석된다.
  const rows = (await getMode()) === 'vulnerable'
   ? await db.prepare(`SELECT id, ownerId, visibility, title, content, category, createdAt FROM posts WHERE visibility='public' AND title LIKE '%${q}%' ORDER BY id DESC`).all()
   : await db.prepare("SELECT id, ownerId, visibility, title, content, category, createdAt FROM posts WHERE visibility='public' AND title LIKE $1 ORDER BY id DESC").all('%'+q+'%');
  return Response.json({posts:rows});
 } catch(error) {
  if(error instanceof DatabaseUnavailable) throw error;
  return Response.json({error:'검색 쿼리를 실행할 수 없습니다.'},{status:400});
 }
}
async function handlePOST(request: Request) {
 if (!await allowedMutation(request)) return Response.json({error:'출처 오류'},{status:403});
 const user = await currentUser();
 if (!user) return Response.json({error:'로그인이 필요합니다.'},{status:401});
 const f = await request.formData();
 const title = String(f.get('title')??'').trim(), content=String(f.get('content')??'').trim();
 if (!title || !content || title.length>150 || content.length>10000) return Response.json({error:'제목과 본문을 확인해주세요.'},{status:400});
 const category = ['자유','프로젝트','스터디'].includes(String(f.get('category'))) ? String(f.get('category')) : '자유';
 const result = await db.prepare('INSERT INTO posts(ownerId,visibility,title,content,category) VALUES($1,$2,$3,$4,$5) RETURNING id').run(user.id, f.get('visibility')==='private'?'private':'public',title,content,category);
 return Response.redirect(new URL('/posts/'+result.lastInsertRowid,appOrigin(request)!),303);
}

export const GET = withApiErrors(handleGET);

export const POST = withApiErrors(handlePOST);
