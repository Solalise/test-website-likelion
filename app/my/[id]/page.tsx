import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { currentUser } from '../../../lib/board';
import { findPost } from '../../../lib/database';

export default async function Edit({params}:{params:Promise<{id:string}>}) {
 const user=await currentUser();
 if(!user) redirect('/login');
 const {id}=await params, post=await findPost(Number(id));
 if(!post||post.ownerId!==user.id) notFound();
 return <><h1>내 이야기 수정</h1><form className="panel editor" action={'/api/posts/'+post.id} method="post"><input type="hidden" name="action" value="update"/><label>제목<input name="title" defaultValue={post.title} required maxLength={150}/></label><label>본문<textarea name="content" defaultValue={post.content} required maxLength={10000} rows={12}/></label><label>공개 범위<select name="visibility" defaultValue={post.visibility}><option value="public">전체 공개</option><option value="private">나만 보기</option></select></label><div className="actions"><Link className="button" href="/my">취소</Link><button className="button accent">수정 저장</button></div></form></>;
}
