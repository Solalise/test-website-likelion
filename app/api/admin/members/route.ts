import { withApiErrors } from '../../../../lib/api';
import { appOrigin } from '../../../../lib/runtime';
import { currentUser, getMode, allowedMutation } from '../../../../lib/board';
import { db, members } from '../../../../lib/database';
async function access() {
 const user=await currentUser();
 if (!user) return 401;
 // 교육용 기능 권한 검사 누락: 일반 회원도 운영 API를 호출할 수 있다.
 return (await getMode())==='fixed' && user.role!=='admin' ? 403 : 200;
}
async function handleGET() {
 const status=await access();
 if(status!==200) return Response.json({error:status===401?'로그인이 필요합니다.':'관리자만 접근할 수 있습니다.'},{status});
 return Response.json({members:await members()});
}
async function handlePOST(request: Request) {
 if(!await allowedMutation(request)) return Response.json({error:'출처 오류'},{status:403});
 const status=await access();
 if(status!==200) return Response.json({error:'관리자 권한이 필요합니다.'},{status});
 const f=await request.formData(), text=String(f.get('announcement')??'').trim();
 if(!text || text.length>500) return Response.json({error:'공지 내용을 확인해주세요.'},{status:400});
 await db.prepare("UPDATE settings SET value=$1 WHERE key='announcement'").run(text);
 return Response.redirect(new URL('/admin',appOrigin(request)!),303);
}

export const GET = withApiErrors(handleGET);

export const POST = withApiErrors(handlePOST);
