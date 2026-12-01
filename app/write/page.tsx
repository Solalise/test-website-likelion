import Link from 'next/link';
import { currentUser } from '../../lib/board';
export default async function Write() {
 const user=await currentUser();
 if(!user) return <section className="panel article"><h1>이야기를 나누려면 로그인해주세요</h1><Link className="button" href="/login">로그인</Link></section>;
 return <><div className="page-heading"><div><span className="eyebrow">SHARE YOUR STORY</span><h1>새 이야기 작성</h1><p>작은 발견도 누군가에게 좋은 시작이 됩니다.</p></div></div><form className="panel editor" action="/api/posts" method="post"><label>게시판<select name="category"><option>자유</option><option>프로젝트</option><option>스터디</option></select></label><label>제목<input name="title" placeholder="어떤 이야기를 나누고 싶으세요?" required maxLength={150}/></label><label>본문<textarea name="content" rows={12} required maxLength={10000} placeholder="여기에 이야기를 적어주세요."/></label><label>공개 범위<select name="visibility"><option value="public">전체 공개</option><option value="private">나만 보기</option></select></label><div className="actions"><Link className="button" href="/">취소</Link><button className="button accent">게시하기</button></div></form></>;
}
