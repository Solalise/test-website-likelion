import Link from "next/link";
import { currentUser, posts, users } from "../../lib/board";
export default async function Admin() {
  const user = await currentUser();
  return <><div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>관리자</h1><p>관리자 계정 전용 기본 화면입니다.</p></div></div>
    {user?.role !== "admin" ? <section className="panel error-panel"><span className="error-code">{user ? "403" : "401"}</span><h2>{user ? "관리자만 접근할 수 있습니다." : "관리자 계정으로 로그인해주세요."}</h2><Link className="button" href="/login">계정 선택</Link></section> : <><div className="notice">Admin으로 로그인했습니다. 관리자 권한 검사는 실습 모드와 관계없이 적용됩니다.</div><div className="info-grid"><section className="panel stat"><span>테스트 계정</span><b>{users.length}</b></section><section className="panel stat"><span>테스트 게시글</span><b>{posts.length}</b></section></div><section className="panel admin-note"><h2>관리자 페이지</h2><p>이번 버전은 관리 화면의 기본 UI만 제공합니다.</p></section></>}
  </>;
}