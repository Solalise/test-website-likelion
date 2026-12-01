import Link from "next/link";
import { currentUser, posts, users } from "../lib/board";
import ModePanel from "./components/ModePanel";
export default async function Home() {
  const user = await currentUser();
  return <><div className="page-heading"><div><div className="eyebrow">COMMUNITY / BOARD</div><h1>자유 게시판</h1><p>테스트 계정으로 로그인하고, 게시글 접근 권한을 확인해보세요.</p></div><span className="local-tag">● 로컬 실습 환경</span></div>
    <ModePanel signedIn={!!user} />
    <section className="panel"><div className="panel-heading"><h2>전체 게시글 <span>03</span></h2><small>고정 테스트 데이터</small></div>
      <div className="table-scroll"><table><thead><tr><th>번호</th><th>제목</th><th>작성자</th><th>공개 상태</th></tr></thead><tbody>
        {posts.map(post => <tr key={post.id}><td className="muted">{post.id}</td><td><Link className="post-link" href={"/posts/" + post.id}>{post.title}</Link>{user?.id === post.ownerId && <small className="mine">내 글</small>}</td><td>{users.find(u => u.id === post.ownerId)?.name}</td><td><span className={"badge " + post.visibility}>{post.visibility === "private" ? "비공개" : "공개"}</span></td></tr>)}
      </tbody></table></div>
      <div className="table-note">목록에는 제목과 공개 상태만 표시됩니다. 본문 조회 시 현재 모드의 권한 정책이 적용됩니다.</div>
    </section>
    <div className="info-grid"><section className="info"><span className="eyebrow">01 / ACCOUNT</span><h3>세 가지 테스트 계정</h3><p>User A, User B, Admin으로 로그인해 동일한 게시글의 접근 결과를 비교하세요.</p><Link href="/login">계정 선택하기 →</Link></section>
      <section className="info"><span className="eyebrow">02 / REQUEST</span><h3>실제 HTTP 요청으로 확인</h3><p>개발 전용 Bearer 토큰과 브라우저 세션은 동일한 권한 검사 로직을 사용합니다.</p><code>GET /api/posts/102</code></section></div>
  </>;
}