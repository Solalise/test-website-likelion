import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import http from "node:http";

const base = "http://127.0.0.1:4000";
const tokens = JSON.parse(readFileSync(new URL("../.local/tokens.json", import.meta.url), "utf8"));
let checks = 0;
async function check(path, status, headers = {}, options = {}) {
  const response = await fetch(base + path, { headers, redirect: "manual", ...options });
  assert.equal(response.status, status, `${path}: 예상 ${status}, 실제 ${response.status}`);
  checks++;
  return response;
}
const auth = id => ({ Authorization: `Bearer ${tokens[id]}` });
const form = (fields, headers = {}) => ({ method: "POST", headers: { Origin: base, ...headers }, body: new URLSearchParams(fields) });
async function mode(value) {
  await check("/api/dev/mode", 303, {}, form({ mode: value }, auth("user-a")));
}
async function login(id) {
  const response = await check("/api/auth/login", 303, {}, form({ userId: id }));
  assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(response.headers.get("set-cookie"), /SameSite=strict/i);
  return { Cookie: response.headers.get("set-cookie").split(";")[0] };
}
try {
  await check("/api/posts/102", 401);
  await check("/api/posts/103", 401);
  await check("/api/posts/102", 401, { Authorization: "Bearer invalid" });
  await mode("fixed");
  for (const id of ["user-a", "user-b"]) {
    const own = id === "user-a" ? 101 : 102;
    const other = own === 101 ? 102 : 101;
    await check(`/api/posts/${own}`, 200, auth(id));
    const denied = await check(`/api/posts/${other}`, 403, auth(id));
    assert.equal((await denied.json()).content, undefined);
    await check("/api/posts/103", 200, auth(id));
  }
  await check("/api/posts/102?mode=vulnerable", 403, auth("user-a"));
  await check("/api/posts/999", 404, auth("user-a"));
  await check("/api/posts/invalid", 404, auth("user-a"));
  const a = await login("user-a");
  const b = await login("user-b");
  const admin = await login("admin");
  await check("/api/posts/101", 200, a);
  await check("/api/posts/102", 403, a);
  await check("/api/posts/102", 200, b);
  await check("/api/posts/101", 200, admin);
  await check("/api/posts/102", 200, admin);
  await check("/api/posts/101", 401, { ...a, Authorization: "Bearer invalid" });
  await check("/api/posts/102", 401, { Cookie: "vb-session=forged.signature" });
  await check("/api/dev/mode", 401, {}, form({ mode: "vulnerable" }));
  await check("/api/dev/mode", 403, {}, { ...form({ mode: "vulnerable" }, a), headers: { ...a, Origin: "http://evil.invalid" } });
  await check("/api/dev/mode", 403, {}, { method: "POST", headers: a, body: new URLSearchParams({ mode: "vulnerable" }) });
  await check("/api/dev/mode", 400, {}, form({ mode: "invalid" }, a));
  const hostStatus = await new Promise((resolve, reject) => {
    const request = http.get(base + "/api/posts/103", { headers: { ...a, Host: "evil.invalid" } }, response => {
      response.resume();
      resolve(response.statusCode);
    });
    request.on("error", reject);
  });
  assert.equal(hostStatus, 403);
  checks++;
  await mode("vulnerable");
  const leaked = await check("/api/posts/102", 200, auth("user-a"));
  const post = await leaked.json();
  assert.equal(post.id, 102);
  assert.equal(post.ownerId, "user-b");
  assert.equal(post.visibility, "private");
  assert.match(post.content, /BRAVO-102/);
  await check("/api/posts/101", 200, auth("user-b"));
  await check("/api/posts/102", 200, a);
  await check("/api/posts/103", 200, auth("user-a"));
  await check("/api/posts/103", 200, auth("user-b"));
  await check("/api/posts/102", 401);
  const deniedAdmin = await check("/admin", 200, a);
  assert.match(await deniedAdmin.text(), /관리자만 접근할 수 있습니다/);
  const allowedAdmin = await check("/admin", 200, admin);
  assert.match(await allowedAdmin.text(), /Admin으로 로그인했습니다/);
  for (const path of ["/", "/login", "/posts/101", "/admin"]) await check(path, 200, admin);
  const logout = await check("/api/auth/logout", 303, {}, form({}, a));
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/i);
  console.log(`HTTP 검증 ${checks}건 통과: 인증, 양방향 IDOR, 공개글, 관리자, 로컬 모드 제한, 세션`);
} finally {
  await mode("fixed");
}
