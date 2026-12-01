import { currentUser, users } from "../../lib/board";
import { labEnabled, localDevelopment } from '../../lib/runtime';
export default async function Login() {
  const user = await currentUser();
  return <><div className="page-heading"><div><div className="eyebrow">LAB TEST ACCOUNTS</div><h1>테스트 계정 로그인</h1><p>제공된 가상 계정을 선택해 실습을 시작하세요. 배포 환경에서는 실습 접근키가 필요합니다.</p></div></div>
    {!labEnabled()&&<div className="notice">현재 읽기 전용으로 둘러볼 수 있습니다. 테스트 계정 로그인은 실습 환경 설정 후 사용할 수 있습니다.</div>}
    {user && <div className="notice">현재 로그인: <b>{user.name}</b> ({user.id}) · 아래에서 계정을 전환할 수 있습니다.</div>}
    <div className="login-grid">{users.map((account, index) => <section className="panel login-card" key={account.id}>
      <div className={"avatar avatar-" + index}>{account.role === "admin" ? "AD" : index === 0 ? "A" : "B"}</div><h2>{account.name}</h2><code>{account.id}</code>
      <p>{account.role === "admin" ? "관리자 화면 및 모든 게시글 조회" : "본인 비공개 게시글 및 공개 게시글 조회"}</p>
      <form action="/api/auth/login" method="post"><input type="hidden" name="userId" value={account.id}/>{!localDevelopment()&&<label>실습 접근키<input name="accessKey" type="password" autoComplete="current-password" required minLength={16}/></label>}<button className="primary" disabled={!labEnabled()}>{account.name}로 로그인</button></form>
    </section>)}</div><p className="muted">교육 전용 계정 선택 기능입니다. 독립된 실습 DB와 접근키를 사용하는 테스트 환경에서 이용하세요.</p>
  </>;
}
