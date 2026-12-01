import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../lib/board";
import "./globals.css";
import DatabaseNotice from './components/DatabaseNotice';
export const metadata: Metadata = { title: "모여 · 개발자 커뮤니티", description: "개발자의 경험과 프로젝트가 모이는 커뮤니티" };
export const dynamic = "force-dynamic";
export const runtime = 'nodejs';
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return <html lang="ko"><body>
    <header><div className="nav"><Link className="brand" href="/">모<span>여.</span><small>DEVELOPER COMMUNITY</small></Link>
      <nav aria-label="메인 메뉴"><Link href="/">게시판</Link><Link href="/my">내 게시글</Link><Link href="/admin">운영</Link></nav>
      <div className="account">{user ? <><span><b>{user.name}</b><small>{user.id}</small></span><form action="/api/auth/logout" method="post"><button className="ghost">로그아웃</button></form></> : <Link className="button" href="/login">로그인</Link>}</div>
    </div></header>
    <main><DatabaseNotice/>{children}</main>
    <footer>모여. Community <span>격리된 보안 교육 전용 · 모든 데이터는 가상입니다.</span><code>{process.env.VULNBOARD_APP_ORIGIN || (process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:'127.0.0.1:4000')}</code></footer>
  </body></html>;
}
