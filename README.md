# VulnBoard 1차 버전

로컬 보안 교육용 독립 게시판입니다. VulnLab 파일이나 실행기는 수정하지 않습니다. 고정된 가상 데이터만 사용하며, 의도한 IDOR 외의 공격 기능은 포함하지 않습니다.

## 실행

Node.js 22 이상이 필요합니다. PowerShell에서는 실행 정책의 영향을 받지 않는 `npm.cmd`를 사용합니다.

```powershell
cd D:\likelion-testwebsite
npm.cmd install
npm.cmd run dev
```

브라우저에서 **http://127.0.0.1:4000** 으로 접속합니다. `localhost` 대신 이 주소를 사용하세요.
서버는 실제 TCP 연결 주소 및 Host를 확인하며 `127.0.0.1`에만 바인딩합니다. 프록시 전달 헤더는 신뢰하지 않습니다. 외부 배포나 터널·리버스 프록시 공개는 하지 마세요.

`npm.cmd run dev`가 제공하는 전용 서버로 실행해야 합니다. `next dev` 직접 실행은 지원하지 않습니다. `NODE_ENV=production`으로 실행하면 서버가 시작되지 않습니다. `npm.cmd run build`는 빌드 검증 용도이며 운영 실행 명령은 제공하지 않습니다.

## 화면 및 계정

| 경로 | 기능 |
| --- | --- |
| `/login` | 테스트 계정 선택, 현재 사용자 표시 |
| `/` | 제목·작성자·공개 상태 목록, 실습 모드 전환 |
| `/posts/101` 등 | 현재 정책에 따른 본문 조회 |
| `/admin` | 관리자 전용 기본 UI. 모든 모드에서 관리자 역할 검사 |

| 표시 이름 | 고유 사용자 ID | 권한 |
| --- | --- | --- |
| User A | `user-a` | 일반 사용자 |
| User B | `user-b` | 일반 사용자 |
| Admin | `admin` | 모든 비공개 게시글 조회 및 관리자 UI |

개발 전용 계정 선택 로그인은 비밀번호를 사용하지 않습니다. 브라우저는 HMAC 서명된 HttpOnly·SameSite=Strict 세션 쿠키를 사용하며 유효 기간은 8시간입니다. 로그아웃 시 쿠키가 삭제됩니다. 서버 재시작 시 기존 세션은 무효화됩니다. Bearer 인증과 브라우저 인증은 동일한 사용자 매핑 및 `readPost` 권한 검사 함수를 사용합니다.

## 데이터 및 IDOR 정책

| 게시글 ID | 소유자 ID | 공개 여부 | 식별 데이터 |
| --- | --- | --- | --- |
| 101 | `user-a` | private | ALPHA-101 |
| 102 | `user-b` | private | BRAVO-102 |
| 103 | `user-a` | public | 공개 안내문 |

목록에는 모든 게시글의 제목·작성자·공개 상태가 의도적으로 표시됩니다. 비공개 본문은 상세 조회에서 검사합니다.

- **취약 모드:** 로그인만 검사합니다. User A가 102를 조회하면 `200`과 User B의 본문이 반환됩니다.
- **수정 모드:** 비공개 게시글은 본인 또는 명시적으로 허용된 Admin만 조회할 수 있습니다. User A의 102 조회는 `403`입니다.
- 두 모드 모두 공개 게시글은 로그인한 사용자에게 `200`을 반환합니다. 미인증 요청은 공개 게시글에도 `401`을 반환합니다.

서버 시작 시 항상 **수정 모드**로 초기화합니다. 로그인 후 게시판의 개발용 UI에서 전환하며 전체 로컬 인스턴스에 적용됩니다. `.local/mode.json`을 서버가 관리하므로 GET 요청의 `?mode=vulnerable` 같은 파라미터로 우회할 수 없습니다.
전환은 개발 환경·로컬 연결·정확한 Host·동일 출처 Origin·로그인을 모두 요구합니다. 이 교육용 전환 기능은 로컬 테스트 사용자 모두에게 제공되며 관리자 권한 우회 실습 기능이 아닙니다.

## VulnLab 실행기 설정용 정보

실제 연결 작업은 포함하지 않았습니다.

- 기본 URL: `http://127.0.0.1:4000`
- 메서드/경로: `GET /api/posts/{id}`
- 인증 헤더: `Authorization: Bearer <해당 계정의 로컬 테스트 토큰>`
- 대상 예: 공격자 `user-a`, 본인 글 `101`, 타인 비공개 글 `102`, 공개 글 `103`
- 응답은 최상위 JSON의 `id`, `ownerId`, `visibility`, `title`, `content`입니다.
- 상태 코드: 성공 `200`, 인증 없음·잘못된 토큰 `401`, 접근 거절 `403`, 없는 게시글 `404`.
- 명시된 Bearer 토큰이 잘못되면 유효한 쿠키가 있어도 `401`입니다.
- 토큰은 첫 개발 서버 실행 시 난수로 생성되어 `.local/tokens.json`에 `user-a`, `user-b` 키로 저장됩니다. Admin Bearer 토큰은 제공하지 않습니다. 화면·서버 로그에 출력하지 않고 Git에서 제외합니다. 파일 삭제 후 재시작하면 새 토큰이 생성됩니다. Windows 파일 접근 권한은 현재 사용자 환경의 ACL을 따릅니다.

토큰을 콘솔에 출력하지 않고 요청하는 PowerShell 예시:

```powershell
$tokens = Get-Content -Raw .local\tokens.json | ConvertFrom-Json
Invoke-RestMethod -Uri 'http://127.0.0.1:4000/api/posts/102' `
  -Headers @{ Authorization = "Bearer $($tokens.'user-a')" }
```

실행기에는 `user-a`와 `user-b` 토큰을 각각 별도 인증 값으로 설정하세요. 브라우저 JavaScript 코드나 URL 쿼리에는 넣지 마세요. 다른 포트에서 브라우저 fetch로 호출하는 CORS 연동은 제공하지 않습니다. VulnLab의 서버 측 로컬 실행기가 같은 PC에서 직접 HTTP 요청하는 구성을 전제로 합니다. WSL·Docker·다른 컴퓨터의 루프백 주소는 별개이므로 이 버전의 연결 대상이 아닙니다.

성공 응답 예시:

```json
{
  "id": 102,
  "ownerId": "user-b",
  "visibility": "private",
  "title": "User B의 비공개 게시글",
  "content": "User B 전용 테스트 데이터 · BRAVO-102\n이 문서는 User B가 작성한 가상의 비공개 학습 기록입니다."
}
```

개발용 모드 API는 `GET /api/dev/mode`와 `POST /api/dev/mode`입니다. POST는 `application/x-www-form-urlencoded`의 `mode=fixed` 또는 `mode=vulnerable`, 인증 및 `Origin: http://127.0.0.1:4000`이 필요합니다. 성공 시 게시판으로 `303` 리다이렉트합니다. 일반 게시글 조회 API는 모드 입력을 받지 않습니다.

## 간단한 검증

서버 실행 중 별도 터미널에서:

```powershell
npm.cmd run test:smoke
```

소수의 핵심 HTTP 시나리오를 확인하며 마지막에 수정 모드로 되돌립니다. 빌드·타입 검증은 `npm.cmd run build`, `npm.cmd run typecheck`를 사용합니다. 관리자 및 접근 거절 상세 화면은 안내 UI를 렌더링하며, 실행기 판정용 실제 HTTP `401`·`403`은 `/api/posts/{id}`에서 반환합니다.
