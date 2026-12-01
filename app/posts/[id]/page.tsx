import Link from 'next/link';
import { currentUser, getMode, readPost, users } from '../../../lib/board';
import { commentsFor } from '../../../lib/database';
import CommentBody from '../../components/CommentBody';
export default async function Detail({params}:{params:Promise<{id:string}>}) {
 const {id}=await params,user=await currentUser(),result=await readPost(user,/^\d+$/.test(id)?Number(id):NaN);
 if(result.status!==200) return <section className="panel error-panel"><span className="error-code">{result.status}</span><h1>{result.error}</h1><Link className="button" href={user?'/':'/login'}>{user?'목록으로':'로그인'}</Link></section>;
 const p=result.post,comments=await commentsFor(p.id),mode=await getMode();
 return <><Link className="back" href="/">게시판으로 돌아가기</Link><article className="panel article"><span className="category">{p.category} · {p.visibility==='private'?'비공개':'공개'}</span><h1>{p.title}</h1><div className="post-meta">{users.find(u=>u.id===p.ownerId)?.name} · {p.createdAt} · #{p.id}</div><div className="post-content">{p.content}</div></article><section className="panel article comments"><h2>함께 나누는 이야기 <span>{comments.length}</span></h2>{comments.map(c=><div className="comment" key={c.id}><b>{users.find(u=>u.id===c.ownerId)?.name}</b><small>{c.createdAt}</small><CommentBody content={c.content} vulnerable={mode==='vulnerable'}/></div>)}{!comments.length&&<p className="empty">첫 번째 댓글로 이야기를 이어주세요.</p>}<form action="/api/comments" method="post"><input type="hidden" name="postId" value={p.id}/><textarea aria-label="댓글" name="content" required maxLength={4000} placeholder="생각을 나눠주세요." rows={3}/><button className="button accent">댓글 등록</button></form></section></>;
}
