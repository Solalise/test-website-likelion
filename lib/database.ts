import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

export interface Post { id: number; ownerId: string; visibility: string; title: string; content: string; category: string; createdAt: string }
export interface Comment { id: number; postId: number; ownerId: string; content: string; createdAt: string }
mkdirSync(join(process.cwd(), ".local"), { recursive: true });
export const db = new DatabaseSync(join(process.cwd(), ".local", "community.sqlite"));
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, ownerId TEXT NOT NULL, visibility TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, category TEXT NOT NULL DEFAULT '자유', createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY, postId INTEGER NOT NULL REFERENCES posts(id), ownerId TEXT NOT NULL, content TEXT NOT NULL, createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT, email TEXT, role TEXT, internalNote TEXT);
 CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
 INSERT OR IGNORE INTO settings VALUES ('announcement', '이번 주 토요일, 함께 만드는 사이드 프로젝트 모임에 참여하세요.');
`);
const insert = db.prepare('INSERT OR IGNORE INTO posts(id,ownerId,visibility,title,content,category) VALUES(?,?,?,?,?,?)');
for (const row of [
 [101,'user-a','private','다음 사이드 프로젝트 기획 메모','ALPHA-101 · 아직 공개하지 않은 민준의 프로젝트 기획입니다.','프로젝트'],
 [102,'user-b','private','스터디 운영진 회의록','BRAVO-102 · 서연의 비공개 운영 기록입니다. 다음 달 스터디 예산은 30만원입니다.','스터디'],
 [103,'user-a','public','작은 아이디어가 프로젝트가 되는 곳','반가워요! 개발하면서 만난 문제, 새로 배운 것, 함께 만들고 싶은 프로젝트를 나눠주세요.','공지'],
 [104,'user-b','public','퇴근 후 한 시간, 타입스크립트 같이 공부해요','매주 수요일 저녁 온라인으로 모여요. 이번 주에는 타입 좁히기와 제네릭을 공부합니다. 댓글로 관심을 남겨주세요!','스터디'],
 [105,'user-a','public','주말에 만든 동네 카페 지도 공유합니다','지도에 좋아하는 카페를 하나씩 추가하다 보니 작은 서비스가 됐어요. 다음에는 북마크 기능을 붙여보려고 합니다.','프로젝트'],
 [106,'admin','public','커뮤니티 이용 안내','서로의 경험을 존중해주세요. 질문할 때는 실행 환경과 시도했던 방법을 함께 적어주시면 좋아요.','공지'],
 [107,'user-b','public','여러분은 개발 기록을 어디에 남기시나요?','블로그와 짧은 메모 사이에서 고민 중이에요. 오래 유지할 수 있는 기록 습관이 궁금합니다.','자유']
]) insert.run(...row);
for (const row of [['user-a','김민준','minjun@example.test','user','MEMBER-ALPHA: 프로젝트 베타 참가자'],['user-b','이서연','seoyeon@example.test','user','MEMBER-BRAVO: 스터디 운영 담당'],['admin','운영팀','team@example.test','admin','ADMIN-ONLY: 가상 운영 데이터']]) db.prepare('INSERT OR IGNORE INTO members VALUES(?,?,?,?,?)').run(...row);
export function allPosts() { return db.prepare('SELECT * FROM posts ORDER BY id DESC').all() as unknown as Post[]; }
export function findPost(id: number) { return db.prepare('SELECT * FROM posts WHERE id=?').get(id) as unknown as Post | undefined; }
export function commentsFor(id: number) { return db.prepare('SELECT * FROM comments WHERE postId=? ORDER BY id').all(id) as unknown as Comment[]; }
export function announcement() { return String(db.prepare("SELECT value FROM settings WHERE key='announcement'").get()?.value ?? ''); }
