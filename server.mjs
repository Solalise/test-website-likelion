import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import next from "next";

if (process.env.NODE_ENV === "production") {
  console.error("VulnBoard는 로컬 개발 환경에서만 실행할 수 있습니다.");
  process.exit(1);
}
process.env.NODE_ENV = "development";
process.env.NEXT_TELEMETRY_DISABLED = "1";
const root = path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
fs.mkdirSync(".local", { recursive: true });
if (!fs.existsSync(".local/tokens.json")) {
  fs.writeFileSync(".local/tokens.json", JSON.stringify({
    "user-a": randomBytes(32).toString("hex"),
    "user-b": randomBytes(32).toString("hex")
  }, null, 2), { mode: 0o600, flag: "wx" });
}
process.env.VULNBOARD_SESSION_SECRET = randomBytes(48).toString("hex");
fs.writeFileSync(".local/mode.json", JSON.stringify({ mode: "vulnerable" }));
const app = next({ dev: true, hostname: "127.0.0.1", port: 4000, dir: process.cwd() });
await app.prepare();
const handler = app.getRequestHandler();
const server = http.createServer((req, res) => {
  // 실제 TCP 연결 주소를 검사한다. 프록시 전달 헤더는 신뢰하지 않는다.
  const localPeer = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");
  const validHost = req.headers.host === "127.0.0.1:4000";
  const mutation = !["GET", "HEAD", "OPTIONS"].includes(req.method ?? "");
  const validOrigin = req.headers.origin === "http://127.0.0.1:4000";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (!localPeer || !validHost || (mutation && !validOrigin)) {
    res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({ error: "로컬의 동일 출처 요청만 허용됩니다." }));
  }
  handler(req, res);
});
server.on("error", (error) => { console.error(error.message); process.exit(1); });
server.listen(4000, "127.0.0.1", () => console.log("VulnBoard: http://127.0.0.1:4000 (기본: 취약 모드 · 가상 데이터 전용)"));
