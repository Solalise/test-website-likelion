// Focused production-runtime checks. Uses a disposable DB and never touches the lab DB.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const require=createRequire(import.meta.url);
const directory=await mkdtemp(join(tmpdir(),'vulnboard-deploy-'));
const base='http://127.0.0.1:4107';
const secret=randomBytes(48).toString('hex'), accessKey=randomBytes(24).toString('hex');
let child,logs='',checks=0;
const env={...process.env,NODE_ENV:'production',VERCEL:'',TURSO_DATABASE_URL:'',TURSO_AUTH_TOKEN:'',
 VULNBOARD_DATABASE_URL:pathToFileURL(join(directory,'test.sqlite')).href,
 VULNBOARD_LAB_ENABLED:'true',VULNBOARD_SESSION_SECRET:secret,VULNBOARD_LAB_ACCESS_KEY:accessKey,VULNBOARD_APP_ORIGIN:base};
async function start(extra={}) {
 logs='';
 child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','4107'],{env:{...env,...extra},stdio:['ignore','pipe','pipe'],windowsHide:true});
 child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
 for(let i=0;i<150;i++) {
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
 const response=await fetch(base+path,{redirect:'manual',...options});
 assert.equal(response.status,status,path+' '+logs);checks++;return response;
}
function form(data,cookie='',origin=base) {
 return {method:'POST',headers:{Origin:origin,...(cookie?{Cookie:cookie}:{})},body:new URLSearchParams(data)};
}
try {
 await start();
 await req('/api/auth/login',401,form({userId:'user-a',accessKey:'incorrect'}));
 await req('/api/auth/login',403,form({userId:'user-a',accessKey},'','https://other.example.test'));
 const login=await req('/api/auth/login',303,form({userId:'user-a',accessKey}));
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
 await stop();await start();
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
 console.log(`${checks} focused production HTTP checks passed (login/session restart, CRUD, modes, lab gate).`);
} finally {
 await stop();
 assert.equal(resolve(dirname(directory)),resolve(tmpdir()));
 assert.ok(basename(directory).startsWith('vulnboard-deploy-'));
 await rm(directory,{recursive:true,force:true});
}
