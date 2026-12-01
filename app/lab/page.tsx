import {currentUser} from '../../lib/board';
import {localDevelopment} from '../../lib/runtime';
import ModePanel from '../components/ModePanel';

export default async function Lab() {
 const base=process.env.VULNBOARD_APP_ORIGIN || (process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:'http://127.0.0.1:4000');
 return <><h1>VulnLab 연동 가이드</h1><p>가상 데이터로 재현하는 네 가지 실제 취약점. 기본 URL: {base}</p>
 <ModePanel signedIn={!!await currentUser()}/><section className="panel article">
 <h2>1. IDOR · 객체 소유자 검사 누락</h2><p>User A(김민준)의 인증으로 GET /api/posts/102 호출. 취약 모드 200 + BRAVO-102, 수정 모드 403.</p>
 <h2>2. 권한 검사 · 관리자 기능 접근</h2><p>일반 회원으로 GET /api/admin/members 호출. 취약 모드에서는 회원 이메일·내부 메모가 노출되고, POST로 공지를 변경할 수 있습니다. 수정 모드 403.</p>
 <h2>3. SQL Injection · 게시글 검색</h2><p>GET /api/posts?q= 에 검색어를 전달합니다. 취약 모드에서 아래 입력은 비공개 글까지 반환합니다. 수정 모드에서는 문자 그대로 검색합니다.</p><pre>{"' OR 1=1 -- "}</pre>
 <h2>4. 저장형 XSS · 댓글</h2><p>공개 게시글에 아래 댓글을 등록한 후 다른 계정으로 같은 글을 열어보세요. 취약 모드에서는 HTML 이벤트가 실행되고, 수정 모드에서는 문자열로 표시됩니다.</p>
 <pre style={{whiteSpace:'pre-wrap'}}>{'<img src="/missing-xss-probe" onerror="document.body.dataset.xss=\'executed\';this.replaceWith(\'XSS 실행 확인\')">'}</pre>
 <p>POST /api/comments · form 필드 postId=103, content=페이로드. 댓글은 DB에 영구 저장됩니다.</p>
 <h2>인증 및 요청</h2><p>브라우저는 로그인 세션을 사용합니다. {localDevelopment()?'로컬에서는 합성 계정을 선택해 로그인합니다.':'배포에서는 실습 접근키로 로그인합니다.'} 실행기용 Bearer 토큰은 서버 환경변수 VULNBOARD_USER_A_TOKEN / VULNBOARD_USER_B_TOKEN으로 설정할 수 있습니다.</p>
 <p>변경 요청에는 Origin: {base} 헤더가 필요합니다. 모드 전환은 POST /api/dev/mode (mode=vulnerable 또는 fixed)입니다.</p>
 <p>{process.env.DATABASE_URL?'Neon PostgreSQL 테스트 DB를 사용합니다. 게시글·댓글·실습 모드는 서버 재시작 후에도 유지됩니다.':'DB 미연결 상태에서는 가상 데이터의 읽기 전용 화면을 제공합니다. 저장과 취약 모드 실습은 DB 연결 후 사용할 수 있습니다.'} 모드 전환은 같은 테스트 DB를 사용하는 실습자 모두에게 적용됩니다.</p>
 </section></>;
}
