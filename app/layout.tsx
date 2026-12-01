import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../lib/board";
import "./globals.css";
export const metadata: Metadata = { title: "VulnBoard · 로컬 보안 실습 게시판", description: "가상 데이터로 학습하는 로컬 IDOR 실습 게시판" };
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return <html lang="ko"><body>
    <header><div className="nav"><Link className="brand" href="/">Vuln<span>Board</span><small>LOCAL LAB</small></Link>
      <nav aria-label="메인 메뉴"><Link href="/">게시판</Link><Link href="/admin">관리자</Link></nav>
      <div className="account">{user ? <><span><b>{user.name}</b><small>{user.id}</small></span><form action="/api/auth/logout" method="post"><button className="ghost">로그아웃</button></form></> : <Link className="button" href="/login">로그인</Link>}</div>
    </div></header>
    <main>{children}</main>
    <footer>VulnBoard v1 <span>로컬 보안 교육 전용 · 모든 데이터는 가상입니다.</span><code>127.0.0.1:4000</code></footer>
  </body></html>;
}