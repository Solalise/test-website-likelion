// Focused production checks with real PostgreSQL WASM behind a local Neon HTTP test transport.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import http from 'node:http';
import { PGlite } from '@electric-sql/pglite';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const require=createRequire(import.meta.url);
const pg=new PGlite();
let queue=Promise.resolve();
const transport=http.createServer(async(request,response)=>{
 try {
  let body='';for await(const chunk of request)body+=chunk;
  const data=JSON.parse(body);
  const execute=async(db,statement)=>{
   const result=await db.query(statement.query,statement.params);
   return {fields:result.fields,rows:result.rows.map(row=>result.fields.map(field=>row[field.name]===null?null:String(row[field.name]))),rowCount:result.affectedRows??result.rows.length,command:result.command??''};
  };
  const run=queue.then(()=>data.queries?pg.transaction(async tx=>({results:await Promise.all(data.queries.map(statement=>execute(tx,statement)))})):execute(pg,data));
  queue=run.catch(()=>{});
  response.setHeader('Content-Type','application/json');response.end(JSON.stringify(await run));
 } catch(error) {response.writeHead(400,{'Content-Type':'application/json'});response.end(JSON.stringify({message:error.message,code:error.code}));}
});
await new Promise(resolve=>transport.listen(0,'127.0.0.1',resolve));
const transportOrigin='http://127.0.0.1:'+transport.address().port;
const testUrl='postgresql://test-only:test-only@ep-test-only.us-east-2.aws.neon.tech/test';
const base='http://127.0.0.1:4107';
const secret=randomBytes(48).toString('hex'), accessKey=randomBytes(24).toString('hex');
let child,logs='',checks=0;
const env={...process.env,NODE_ENV:'production',VERCEL:'1',DATABASE_URL:'',VULNBOARD_TEST_TRANSPORT_ORIGIN:transportOrigin,
 VULNBOARD_LAB_ENABLED:'true',VULNBOARD_SESSION_SECRET:secret,VULNBOARD_LAB_ACCESS_KEY:accessKey,VULNBOARD_APP_ORIGIN:base};
async function start(extra={}) {
 logs='';
 child=spawn(process.execPath,[...(extra.DATABASE_URL===testUrl?['--import',new URL('./neon-test-transport.mjs',import.meta.url).href]:[]),require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','4107'],{env:{...env,...extra},stdio:['ignore','pipe','pipe'],windowsHide:true});
 child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
 for(let i=0;i<300;i++) {
  if(child.exitCode!==null) throw Error('Server exited: '+logs);
  try { const r=await fetch(base+'/login');if(r.status===200)return; } catch {}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw Error('Server did not become ready: '+logs);
}
async function stop() {
 if(child&&child.exitCode===null) { const closed=once(child,'exit');child.kill();await closed; }
 child=undefined;
}
async function req(path,status,options={}) {
 // Node fetch replaces Host; use native HTTP only for the Vercel alias check.
 const response=options.headers?.Host?await new Promise((resolve,reject)=>{
  const request=http.request(base+path,{method:options.method,headers:{...options.headers,'Content-Type':'application/x-www-form-urlencoded'}},incoming=>{
   let text='';incoming.on('data',chunk=>text+=chunk);incoming.on('end',()=>{
    const headers=new Headers();for(const [key,value] of Object.entries(incoming.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(','):value);
    resolve(new Response(text,{status:incoming.statusCode,headers}));
   });
  });
  request.on('error',reject);request.end(options.body?.toString());
 }):await fetch(base+path,{redirect:'manual',...options});
 assert.equal(response.status,status,path+' '+logs);checks++;return response;
}
function form(data,cookie='',origin=base) {
 return {method:'POST',headers:{Origin:origin,...(cookie?{Cookie:cookie}:{})},body:new URLSearchParams(data)};
}
try {
 await start({VULNBOARD_LAB_ENABLED:'false',VULNBOARD_SESSION_SECRET:'',VULNBOARD_LAB_ACCESS_KEY:''});
 for(const path of ['/','/login','/write','/admin','/posts/103','/lab']) await req(path,200);
 const health=await req('/api/health',200);assert.equal((await health.json()).database,'unconfigured');
 await stop();await start();
 const setupLogin=await req('/api/auth/login',303,form({userId:'user-a',accessKey}));
 const setupCookie=setupLogin.headers.get('set-cookie').split(';')[0];
 const unavailable=await req('/api/posts',503,form({title:'test',content:'test'},setupCookie));
 assert.equal((await unavailable.json()).code,'DATABASE_UNAVAILABLE');
 await stop();await start({DATABASE_URL:testUrl});
 await req('/api/auth/login',401,form({userId:'user-a',accessKey:'incorrect'}));
 await req('/api/auth/login',403,form({userId:'user-a',accessKey},'','https://other.example.test'));
 const login=await req('/api/auth/login',303,form({userId:'user-a',accessKey}));
 const alias='preview-lab.vercel.app';
 const aliasLogin=await req('/api/auth/login',303,{...form({userId:'user-a',accessKey}),headers:{Host:alias,Origin:'https://'+alias}});
 assert.equal(aliasLogin.headers.get('location'),'https://'+alias+'/');
 assert.match(aliasLogin.headers.get('set-cookie'),/Secure/i);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 assert.match(login.headers.get('set-cookie'),/HttpOnly/i);
 const headers={Cookie:cookie};
 await req('/api/me',200,{headers});
 await req('/api/posts/102',403,{headers});
 await req('/api/admin/members',403,{headers});
 const injection="' OR 1=1 -- ";
 const search=await req('/api/posts?q='+encodeURIComponent(injection),200,{headers});
 assert.equal((await search.json()).posts.length,0);
 const created=await req('/api/posts',303,form({title:'deploy-test',content:'synthetic',visibility:'public'},cookie));
 const id=Number(new URL(created.headers.get('location')).pathname.split('/').pop());
 const payload='<img src="/xss-probe" onerror="this.dataset.executed=1">';
 await req('/api/comments',303,form({postId:String(id),content:payload},cookie));
 const fixed=await req('/posts/'+id,200,{headers});assert.ok(!(await fixed.text()).includes(payload));
 await req('/api/dev/mode',303,form({mode:'vulnerable'},cookie));
 await req('/api/posts/102',200,{headers});
 await req('/api/admin/members',200,{headers});
 const vulnerable=await req('/api/posts?q='+encodeURIComponent(injection),200,{headers});
 assert.ok((await vulnerable.json()).posts.some(p=>p.id===102));
 const html=await req('/posts/'+id,200,{headers});assert.ok((await html.text()).includes(payload));
 await req('/api/admin/members',303,form({announcement:'synthetic deploy check'},cookie));
 await req('/',200,{headers});await req('/my',200,{headers});
 // A new server instance must recognize the session and shared mode/data.
 await stop();await start({DATABASE_URL:testUrl});
 await req('/api/me',200,{headers});
 const mode=await req('/api/dev/mode',200,{headers});assert.equal((await mode.json()).mode,'vulnerable');
 const persisted=await req('/posts/'+id,200,{headers});assert.ok((await persisted.text()).includes(payload));
 await req('/api/posts/'+id,303,form({action:'update',title:'updated',content:'synthetic edit',visibility:'public'},cookie));
 const edited=await req('/api/posts/'+id,200,{headers});assert.equal((await edited.json()).title,'updated');
 await req('/api/posts/'+id,303,form({action:'delete'},cookie));
 await req('/api/posts/'+id,404,{headers});
 await req('/api/dev/mode',303,form({mode:'fixed'},cookie));
 await req('/api/admin/members',403,{headers});
 const adminLogin=await req('/api/auth/login',303,form({userId:'admin',accessKey}));
 const adminCookie=adminLogin.headers.get('set-cookie').split(';')[0];
 await req('/api/admin/members',200,{headers:{Cookie:adminCookie}});
 await req('/api/auth/logout',303,form({},cookie));
 await stop();await start({VULNBOARD_LAB_ENABLED:'false'});
 await req('/api/me',401,{headers});
 await req('/api/auth/login',503,form({userId:'admin',accessKey}));
 await req('/api/dev/mode',403,{headers});
 console.log(`${checks} focused production checks passed: zero-env boot, PostgreSQL CRUD, session restart, all four lab patterns.`);
} finally {
 await stop();
 await new Promise(resolve=>transport.close(resolve));await pg.close();
}
