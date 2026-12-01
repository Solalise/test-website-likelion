import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cookies, headers } from "next/headers";
import { findPost } from "./database";

export const users = [
  { id: "user-a", name: "김민준", role: "user" },
  { id: "user-b", name: "이서연", role: "user" },
  { id: "admin", name: "운영팀", role: "admin" },
] as const;
export type User = typeof users[number];
export type Mode = "vulnerable" | "fixed";
export const posts = [
  { id: 101, ownerId: "user-a", visibility: "private", title: "User A의 비공개 게시글", content: "User A 전용 테스트 데이터 · ALPHA-101\n이 문서는 User A가 작성한 가상의 비공개 학습 기록입니다." },
  { id: 102, ownerId: "user-b", visibility: "private", title: "User B의 비공개 게시글", content: "User B 전용 테스트 데이터 · BRAVO-102\n이 문서는 User B가 작성한 가상의 비공개 학습 기록입니다." },
  { id: 103, ownerId: "user-a", visibility: "public", title: "VulnBoard에 오신 것을 환영합니다", content: "모든 로그인 사용자가 조회할 수 있는 공개 게시글입니다.\n이 게시판에는 가상 테스트 데이터만 사용됩니다." },
] as const;
export function isDev() { return process.env.NODE_ENV === "development"; }
const localFile = (name: string) => join(process.cwd(), ".local", name);
export function getMode(): Mode {
  if (!isDev()) return "fixed";
  try { return JSON.parse(readFileSync(localFile("mode.json"), "utf8")).mode === "vulnerable" ? "vulnerable" : "fixed"; }
  catch { return "fixed"; }
}
export function setMode(mode: Mode) {
  if (!isDev()) throw new Error("개발 환경 전용");
  writeFileSync(localFile("mode.json"), JSON.stringify({ mode }));
}
function sign(value: string) {
  const secret = process.env.VULNBOARD_SESSION_SECRET;
  if (!secret) throw new Error("npm run dev로 실행해주세요.");
  return createHmac("sha256", secret).update(value).digest("hex");
}
function equal(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function makeSession(user: User) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, expires: Date.now() + 8 * 60 * 60 * 1000 })).toString("base64url");
  return payload + "." + sign(payload);
}
export async function currentUser(): Promise<User | null> {
  if (!isDev()) return null;
  const authorization = (await headers()).get("authorization");
  // 명시된 잘못된 Bearer 토큰을 쿠키 세션으로 대체하지 않는다.
  if (authorization !== null) {
    const match = /^Bearer ([^\s]+)$/i.exec(authorization);
    if (!match) return null;
    try {
      const tokens = JSON.parse(readFileSync(localFile("tokens.json"), "utf8")) as Record<string, string>;
      return users.find(user => user.role !== "admin" && typeof tokens[user.id] === "string" && equal(tokens[user.id], match[1])) ?? null;
    } catch { return null; }
  }
  const value = (await cookies()).get("vb-session")?.value;
  if (!value) return null;
  try {
    const [payload, signature, extra] = value.split(".");
    if (extra || !signature || !equal(sign(payload), signature)) return null;
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof session.expires !== "number" || session.expires < Date.now()) return null;
    return users.find(user => user.id === session.id) ?? null;
  } catch { return null; }
}
export function readPost(user: User | null, id: number) {
  if (!user) return { status: 401, error: "로그인이 필요합니다." } as const;
  const post = findPost(id);
  if (!post) return { status: 404, error: "게시글을 찾을 수 없습니다." } as const;
  if (getMode() === "fixed" && post.visibility === "private" && post.ownerId !== user.id && user.role !== "admin")
    return { status: 403, error: "작성자 또는 관리자만 조회할 수 있습니다." } as const;
  // 의도적인 IDOR: 취약 모드에서는 비공개 게시글의 소유자 검사를 생략한다.
  return { status: 200, post } as const;
}
export async function localMutation(request: Request) {
  return isDev() && request.headers.get("host") === "127.0.0.1:4000"
    && request.headers.get("origin") === "http://127.0.0.1:4000";
}

