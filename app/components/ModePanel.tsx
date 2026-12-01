import { getMode, isDev } from "../../lib/board";
export default function ModePanel({ signedIn }: { signedIn: boolean }) {
  const mode = getMode();
  return <aside className={"mode " + mode}>
    <div><span className="eyebrow">IDOR 실습 모드</span><h2><i />{mode === "fixed" ? "수정 모드 · Fixed" : "취약 모드 · Vulnerable"}</h2>
      <p>{mode === "fixed" ? "비공개 게시글에 소유자 검사를 적용합니다. 작성자와 관리자만 조회할 수 있습니다." : "의도적으로 소유자 검사가 누락되어 있습니다. 다른 사용자의 비공개 게시글도 조회됩니다."}</p></div>
    {isDev() && signedIn ? <form action="/api/dev/mode" method="post" className="switch" aria-label="실습 모드 전환">
      <button name="mode" value="vulnerable" aria-pressed={mode === "vulnerable"}>취약 모드</button>
      <button name="mode" value="fixed" aria-pressed={mode === "fixed"}>수정 모드</button>
    </form> : <small>로그인 후 로컬 개발 환경에서 전환할 수 있습니다.</small>}
  </aside>;
}