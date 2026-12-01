import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '../../lib/board';
import { allPosts } from '../../lib/database';

export default async function MyPosts() {
 const user=await currentUser();
 if(!user) redirect('/login');
 const posts=(await allPosts()).filter(p=>p.ownerId===user.id);
 return <><div className="page-heading"><div><span className="eyebrow">MY STORIES</span><h1>내 게시글 관리</h1><p>내가 작성한 이야기와 비공개 기록을 관리하세요.</p></div><Link className="button accent" href="/write">새 글 작성</Link></div><section className="panel article">{!posts.length&&<p>아직 작성한 게시글이 없습니다.</p>}{posts.map(p=><div className="comment" key={p.id}><span className="category">{p.category} · {p.visibility==='private'?'비공개':'공개'}</span><h2><Link href={'/posts/'+p.id}>{p.title}</Link></h2><form action={'/api/posts/'+p.id} method="post"><input type="hidden" name="action" value="delete"/><div className="actions"><Link className="button" href={'/my/'+p.id}>수정</Link><button className="button">삭제</button></div></form></div>)}</section></>;
}
