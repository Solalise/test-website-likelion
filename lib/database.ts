import type { Client, InStatement, InValue } from '@libsql/client';
import { schema, seedPosts, seedMembers } from './seed';

export interface Post { id:number; ownerId:string; visibility:string; title:string; content:string; category:string; createdAt:string }
export interface Comment { id:number; postId:number; ownerId:string; content:string; createdAt:string }

// No filesystem access or connection during module evaluation / next build.
let ready:Promise<Client>|undefined;
async function connect():Promise<Client> {
 const url=process.env.TURSO_DATABASE_URL;
 let client:Client;
 if(url) {
  if(!/^(libsql|https):\/\//.test(url)||!process.env.TURSO_AUTH_TOKEN)
   throw new Error('TURSO_DATABASE_URL(libsql:// 또는 https://)과 TURSO_AUTH_TOKEN을 설정해주세요.');
  const {createClient}=await import('@libsql/client/web');
  client=createClient({url,authToken:process.env.TURSO_AUTH_TOKEN});
 } else {
  if(process.env.VERCEL==='1') throw new Error('Vercel에는 전용 테스트 TURSO_DATABASE_URL과 TURSO_AUTH_TOKEN이 필요합니다.');
  const {mkdirSync}=await import('node:fs');
  mkdirSync('.local',{recursive:true});
  const {createClient}=await import('@libsql/client');
  client=createClient({url:process.env.VULNBOARD_DATABASE_URL??'file:.local/community.sqlite'});
 }
 try {
  await client.batch(schema,'write');
  // Atomic seed once per database, including concurrent cold starts.
  await client.batch([
   ...seedPosts.map(row=>({sql:'INSERT OR IGNORE INTO posts(id,ownerId,visibility,title,content,category) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key=?)',args:[...row,'seed-v1']})),
   ...seedMembers.map(row=>({sql:'INSERT OR IGNORE INTO members SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key=?)',args:[...row,'seed-v1']})),
   {sql:"INSERT OR IGNORE INTO settings VALUES ('mode',?)",args:[process.env.NODE_ENV==='development'&&process.env.VERCEL!=='1'?'vulnerable':'fixed']},
   "INSERT OR IGNORE INTO settings VALUES ('seed-v1','done')"
  ],'write');
  return client;
 } catch(error) { client.close();throw error; }
}
async function connection() {
 if(!ready) ready=connect().catch(error=>{ready=undefined;throw error;});
 return ready;
}
export const db={
 prepare(sql:string) {
  return {
   async all(...args:InValue[]) { return (await (await connection()).execute({sql,args})).rows; },
   async get(...args:InValue[]) { return (await (await connection()).execute({sql,args})).rows[0]; },
   async run(...args:InValue[]) { return (await connection()).execute({sql,args}); }
  };
 },
 async batch(statements:InStatement[]) { return (await connection()).batch(statements,'write'); }
};
export async function allPosts() { return await db.prepare('SELECT * FROM posts ORDER BY id DESC').all() as unknown as Post[]; }
export async function findPost(id:number) { if(!Number.isSafeInteger(id)) return undefined; return await db.prepare('SELECT * FROM posts WHERE id=?').get(id) as unknown as Post|undefined; }
export async function commentsFor(id:number) { return await db.prepare('SELECT * FROM comments WHERE postId=? ORDER BY id').all(id) as unknown as Comment[]; }
export async function announcement() { return String((await db.prepare("SELECT value FROM settings WHERE key='announcement'").get())?.value??''); }
