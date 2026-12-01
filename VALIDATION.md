# 검증 결과

- Next.js production build 통과.
- TypeScript tsc --noEmit 통과.
- node scripts/lab-smoke.mjs: 33개 HTTP 검사 통과.
- SQL Injection, 저장형 XSS HTML 출력, IDOR, 관리자 역할 검사 누락을 취약·수정 모드에서 비교.
- SQLite 게시글·댓글 저장, 본인 글 수정·삭제, 타인 변경 거부 확인.
- 브라우저 자동화는 native pipe 연결 실패로 실행하지 못함. 실제 브라우저 이벤트 실행 및 시각적 레이아웃 검증은 미완료. XSS는 서버 HTML에서 비이스케이프 출력과 수정 모드의 이스케이프 출력을 검사함.

테스트 종료 상태는 수정 모드입니다. 서버 재시작 시 취약 모드가 됩니다.
