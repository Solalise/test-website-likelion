import { databaseState } from '../../lib/database';

export default async function DatabaseNotice() {
 const state=await databaseState();
 if(state==='connected') return null;
 return <aside className="notice" role="status"><b>{state==='unconfigured'?'DB 연결 준비 중':'DB에 연결할 수 없습니다'}</b><p>현재 가상 데이터의 읽기 전용 화면입니다. 게시글·댓글 저장과 모드 변경은 Neon 연결 후 사용할 수 있습니다.</p></aside>;
}
