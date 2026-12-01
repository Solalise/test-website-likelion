# 모여 · VulnLab 교육용 커뮤니티

Next.js, TypeScript, SQLite(node:sqlite) 기반 로컬 실습 게시판입니다. 모든 계정과 데이터는 가상이며 운영 DB에 연결하지 않습니다.

## 실행

Node.js 24 이상 권장. PowerShell:

```powershell
npm.cmd install
npm.cmd run dev
```

http://127.0.0.1:4000 에 접속하세요. 전용 서버는 루프백에만 바인딩하고 Host와 변경 요청의 Origin을 확인합니다. 외부 배포용이 아닙니다. next dev 대신 위 명령을 사용하세요.

로그인 화면에서 김민준(user-a), 이서연(user-b), 운영팀(admin)을 선택합니다. 비밀번호 없는 합성 계정 선택 방식이며 서명된 HttpOnly 세션을 사용합니다.

## 기능

- `/`: 목록, 카테고리, 검색
- `/posts/103`: 상세 조회, 댓글 작성과 출력
- `/write`: 공개·비공개 게시글 작성
- `/my`: 본인 게시글 수정 및 삭제
- `/admin`: 회원 정보 조회, 커뮤니티 공지 변경
- `/lab`: 네 가지 취약점 재현 안내

DB는 `.local/community.sqlite`에 자동 생성됩니다. 게시글과 댓글은 재시작 후에도 유지됩니다. 101은 user-a의 개인 기록, 102는 user-b의 개인 기록, 103~107은 공개 글입니다.

## 취약 패턴

서버는 취약 모드로 시작합니다. 홈 하단 또는 /lab에서 로그인 후 수정 모드와 비교할 수 있습니다. 전환은 전체 로컬 인스턴스에 적용됩니다.

| 패턴 | 소스 | 재현 |
| --- | --- | --- |
| SQL Injection | app/api/posts/route.ts | 검색어가 SQL 문자열에 직접 결합 |
| 저장형 XSS | app/components/CommentBody.tsx | 댓글을 dangerouslySetInnerHTML로 출력 |
| IDOR | lib/board.ts의 readPost | user-a로 GET /api/posts/102 호출 시 타인 비공개 본문 반환 |
| 역할 검증 누락 | app/api/admin/members/route.ts 및 app/admin/page.tsx | 일반 회원이 회원 정보 조회·공지 변경 가능 |

SQL 검색 입력: `' OR 1=1 -- `

로컬 DOM만 변경하는 XSS 댓글:

```html
<img src="/missing-xss-probe" onerror="document.body.dataset.xss='executed';this.replaceWith('XSS 실행 확인')">
```

수정 모드에서는 SQL 바인딩, 댓글 텍스트 출력, 객체 소유자 및 관리자 역할 검사를 적용합니다. 게시글 수정·삭제는 두 모드 모두 작성자만 가능합니다.

실행기 인증은 `.local/tokens.json`의 user-a/user-b 토큰을 Authorization: Bearer 헤더로 전달합니다. 브라우저는 세션 쿠키를 사용합니다. 토큰과 DB는 Git에서 제외됩니다. 변경 요청에는 Origin: http://127.0.0.1:4000 헤더가 필요합니다. API 상태 코드는 미인증 401, 권한 거부 403, 없는 글 404입니다.

## 검증

```powershell
npm.cmd run typecheck
npm.cmd run build
# 개발 서버 실행 중 별도 터미널
node scripts/lab-smoke.mjs
```

통합 검증은 네 가지 취약점의 취약·수정 모드 차이와 SQLite 저장을 확인합니다. 검증용 글·댓글을 정리하고 공지를 초기 문구로 복원하며 수정 모드로 종료합니다. 발표 전 취약 모드로 전환하거나 서버를 재시작하세요.
