import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { schema, seedPosts, seedMembers } from './seed';

export interface Post { id:number; ownerId:string; visibility:string; title:string; content:string; category:string; createdAt:string }
export interface Comment { id:number; postId:number; ownerId:string; content:string; createdAt:string }
type Value=string|number|boolean|null;
type Row=Record<string, unknown>;
type Statement={sql:string;args?:Value[]};
export class DatabaseUnavailable extends Error {
 constructor() { super('Neon DB 연결이 필요합니다. Vercel의 DATABASE_URL을 확인해주세요.');this.name='DatabaseUnavailable'; }
}
export const defaultAnnouncement='이번 주 토요일, 함께 만드는 사이드 프로젝트 모임에 참여하세요.';
export function databaseConfigured() { return Boolean(process.env.DATABASE_URL?.trim()); }
let ready:Promise<NeonQueryFunction<false,false>>|undefined;
let failed=false;
function normalize(row:Row):Row {
 const names:Record<string,string>={ownerid:'ownerId',postid:'postId',createdat:'createdAt',internalnote:'internalNote'};
 return Object.fromEntries(Object.entries(row).map(([key,value])=>[names[key]??key,value]));
}
async function initialize() {
 try {
  const url=process.env.DATABASE_URL?.trim();
  if(!url||!/^postgres(ql)?:\/\//.test(url)) throw new DatabaseUnavailable();
  const sql=neon(url);
  // One HTTP transaction; the advisory lock serializes cold-start schema/seed setup.
  await sql.transaction([
   sql.query('SELECT pg_advisory_xact_lock(71073101)'),
   ...schema.map(statement=>sql.query(statement)),
   ...seedPosts.map(row=>sql.query('INSERT INTO posts(id,ownerId,visibility,title,content,category) SELECT $1,$2,$3,$4,$5,$6 WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key=$7) ON CONFLICT(id) DO NOTHING',[...row,'seed-v1'])),
   ...seedMembers.map(row=>sql.query('INSERT INTO members(id,name,email,role,internalNote) SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key=$6) ON CONFLICT(id) DO NOTHING',[...row,'seed-v1'])),
   sql.query("INSERT INTO settings(key,value) VALUES('announcement',$1) ON CONFLICT(key) DO NOTHING",[defaultAnnouncement]),
   sql.query("INSERT INTO settings(key,value) VALUES('mode','fixed') ON CONFLICT(key) DO NOTHING"),
   sql.query("INSERT INTO settings(key,value) VALUES('seed-v1','done') ON CONFLICT(key) DO NOTHING")
  ],{fetchOptions:{signal:AbortSignal.timeout(8000)}});
  failed=false;return sql;
 } catch { failed=true;throw new DatabaseUnavailable(); }
}
async function connection() {
 if(!ready) ready=initialize().catch(error=>{ready=undefined;throw error;});
 return ready;
}
async function query(text:string,args:Value[]=[]) {
 const sql=await connection();
 try {
  const rows=await sql.query(text,args,{fetchOptions:{signal:AbortSignal.timeout(8000)}});
  failed=false;return rows.map(row=>normalize(row));
 } catch(error) {
  // PostgreSQL syntax errors remain visible to the search exercise as HTTP 400.
  if(error && typeof error==='object' && 'code' in error && /^42[A-Z0-9]{3}$/.test(String(error.code))) throw error;
  failed=true;throw new DatabaseUnavailable();
 }
}
export const db={
 prepare(text:string) {
  return {
   all:(...args:Value[])=>query(text,args),
   async get(...args:Value[]) { return (await query(text,args))[0]; },
   async run(...args:Value[]) { const rows=await query(text,args);return {lastInsertRowid:Number(rows[0]?.id??0)}; }
  };
 },
 async batch(statements:Statement[]) {
  const sql=await connection();
  try { await sql.transaction(statements.map(s=>sql.query(s.sql,s.args??[])),{fetchOptions:{signal:AbortSignal.timeout(8000)}}); }
  catch {failed=true;throw new DatabaseUnavailable();}
 }
};
export async function databaseState():Promise<'unconfigured'|'unavailable'|'connected'> {
 if(!databaseConfigured()) return 'unconfigured';
 try {await connection();return failed?'unavailable':'connected';} catch {return 'unavailable';}
}
const demoPosts:Post[]=seedPosts.map(row=>({id:Number(row[0]),ownerId:String(row[1]),visibility:String(row[2]),title:String(row[3]),content:String(row[4]),category:String(row[5]),createdAt:'2026-12-01 09:00:00'}));
async function readOrDemo<T>(read:()=>Promise<T>,fallback:T):Promise<T> {
 if(!databaseConfigured()) return fallback;
 try {return await read();} catch {return fallback;}
}
export async function allPosts() {return readOrDemo(async()=>await db.prepare('SELECT * FROM posts ORDER BY id DESC').all() as unknown as Post[],[...demoPosts].reverse());}
export async function findPost(id:number) {
 if(!Number.isSafeInteger(id)) return undefined;
 return readOrDemo(async()=>await db.prepare('SELECT * FROM posts WHERE id=$1').get(id) as unknown as Post|undefined,demoPosts.find(p=>p.id===id));
}
export async function commentsFor(id:number) {return readOrDemo(async()=>await db.prepare('SELECT * FROM comments WHERE postId=$1 ORDER BY id').all(id) as unknown as Comment[],[]);}
export async function announcement() {return readOrDemo(async()=>String((await db.prepare("SELECT value FROM settings WHERE key='announcement'").get())?.value??defaultAnnouncement),defaultAnnouncement);}
export async function members():Promise<Row[]> {return readOrDemo<Row[]>(()=>db.prepare('SELECT * FROM members ORDER BY id').all(),seedMembers.map(row=>({id:row[0],name:row[1],email:row[2],role:row[3],internalNote:row[4]})));}
export async function storedMode() {return readOrDemo(async()=>String((await db.prepare("SELECT value FROM settings WHERE key='mode'").get())?.value??'fixed'),'fixed');}
