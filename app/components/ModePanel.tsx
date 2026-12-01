import { labEnabled } from '../../lib/runtime';
import { getMode } from "../../lib/board";
export default async function ModePanel({ signedIn }: { signedIn: boolean }) {
  const mode = await getMode();
  return <aside className={"mode " + mode}>
    <div><span className="eyebrow">VulnLab · 4가지 취약점</span><h2><i />{mode === "fixed" ? "수정 모드 · Fixed" : "취약 모드 · Vulnerable"}</h2>
      <p>{mode === "fixed" ? "소유자·관리자 검사, SQL 매개변수 바인딩, 댓글 HTML 이스케이프를 적용합니다." : "IDOR, 운영 권한 검사 누락, 검색 SQL 인젝션, 댓글 저장형 XSS가 활성화됩니다."}</p></div>
    {labEnabled() && signedIn ? <form action="/api/dev/mode" method="post" className="switch" aria-label="실습 모드 전환">
      <button name="mode" value="vulnerable" aria-pressed={mode === "vulnerable"}>취약 모드</button>
      <button name="mode" value="fixed" aria-pressed={mode === "fixed"}>수정 모드</button>
    </form> : <small>실습이 활성화된 테스트 환경에서 로그인 후 전환할 수 있습니다.</small>}
  </aside>;
}
