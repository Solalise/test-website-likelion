import Link from "next/link";
import { currentUser, readPost, users } from "../../../lib/board";
import ModePanel from "../../components/ModePanel";
export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const result = readPost(user, /^\d+$/.test(id) ? Number(id) : NaN);
  return <><Link className="back" href="/">← 게시글 목록</Link><div className="page-heading"><div><div className="eyebrow">POST / {id}</div><h1>게시글 상세</h1></div></div><ModePanel signedIn={!!user}/>
    {result.status !== 200 ? <section className="panel error-panel"><span className="error-code">{result.status}</span><h2>{result.error}</h2><p>본문은 반환되지 않았습니다. 계정과 현재 실습 모드를 확인해주세요.</p><Link className="button" href={result.status === 401 ? "/login" : "/"}>{result.status === 401 ? "로그인하기" : "목록으로 돌아가기"}</Link></section>
      : <article className="panel article"><span className={"badge " + result.post.visibility}>{result.post.visibility === "private" ? "비공개" : "공개"}</span><h2>{result.post.title}</h2><div className="post-meta"><span>게시글 ID <b>{result.post.id}</b></span><span>작성자 <b>{users.find(u => u.id === result.post.ownerId)?.name}</b></span><span>소유자 ID <code>{result.post.ownerId}</code></span></div><div className="post-content">{result.post.content}</div></article>}
  </>;
}