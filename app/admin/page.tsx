import {currentUser,getMode} from '../../lib/board';
import {db,announcement,allPosts} from '../../lib/database';
export default async function Admin(){
 const user=await currentUser();
 if(!user || (await getMode()==='fixed'&&user.role!=='admin')) return <section className="panel error-panel"><span className="error-code">{user?'403':'401'}</span><h1>관리자만 접근할 수 있습니다.</h1></section>;
 const members=await db.prepare('SELECT * FROM members').all();
 return <><div className="page-heading"><div><span className="eyebrow">COMMUNITY OPERATIONS</span><h1>커뮤니티 운영</h1><p>회원 현황과 커뮤니티 공지를 관리합니다.</p></div></div>{user.role==='admin'&&<p className="notice">Admin으로 로그인했습니다.</p>}<div className="info-grid"><section className="panel stat"><span>전체 회원</span><b>{members.length}</b></section><section className="panel stat"><span>전체 이야기</span><b>{(await allPosts()).length}</b></section></div><section className="panel article comments"><h2>회원 관리</h2><div className="table-scroll"><table><thead><tr><th>회원</th><th>이메일</th><th>권한</th><th>내부 메모</th></tr></thead><tbody>{members.map(m=><tr key={String(m.id)}><td>{String(m.name)}</td><td>{String(m.email)}</td><td>{String(m.role)}</td><td>{String(m.internalNote)}</td></tr>)}</tbody></table></div></section><form className="panel editor comments" action="/api/admin/members" method="post"><h2>커뮤니티 공지</h2><label>홈 화면 공지<textarea name="announcement" defaultValue={await announcement()} maxLength={500} required rows={3}/></label><button className="button accent">공지 저장</button></form></>;
}
