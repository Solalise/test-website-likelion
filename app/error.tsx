'use client';
import Link from 'next/link';

export default function ErrorPage({reset}:{reset:()=>void}) {
 return <section className="panel error-panel"><h1>화면을 불러오지 못했습니다.</h1><p>잠시 후 다시 시도해주세요.</p><div className="actions"><Link className="button" href="/">게시판으로</Link><button className="button accent" onClick={reset}>다시 시도</button></div></section>;
}
