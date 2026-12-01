import { currentUser, users } from "../../lib/board";
export default async function Login() {
  const user = await currentUser();
  return <><div className="page-heading"><div><div className="eyebrow">LOCAL TEST ACCOUNTS</div><h1>테스트 계정 로그인</h1><p>비밀번호 없이 제공된 가상 계정을 선택해 실습을 시작하세요.</p></div></div>
    {user && <div className="notice">현재 로그인: <b>{user.name}</b> ({user.id}) · 아래에서 계정을 전환할 수 있습니다.</div>}
    <div className="login-grid">{users.map((account, index) => <section className="panel login-card" key={account.id}>
      <div className={"avatar avatar-" + index}>{account.role === "admin" ? "AD" : index === 0 ? "A" : "B"}</div><h2>{account.name}</h2><code>{account.id}</code>
      <p>{account.role === "admin" ? "관리자 화면 및 모든 게시글 조회" : "본인 비공개 게시글 및 공개 게시글 조회"}</p>
      <form action="/api/auth/login" method="post"><input type="hidden" name="userId" value={account.id}/><button className="primary">{account.name}로 로그인</button></form>
    </section>)}</div><p className="muted">교육 전용 계정 선택 기능입니다. 개발 환경과 로컬 연결에서만 사용할 수 있습니다.</p>
  </>;
}