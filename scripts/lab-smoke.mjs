import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
const base='http://127.0.0.1:4000',tokens=JSON.parse(readFileSync('.local/tokens.json','utf8'));
const auth={Authorization:'Bearer '+tokens['user-a']};
let checks=0,commentId,postId;
async function req(path,status,options={}){const r=await fetch(base+path,{redirect:'manual',...options});assert.equal(r.status,status,path);checks++;return r;}
const form=(data)=>({method:'POST',headers:{...auth,Origin:base},body:new URLSearchParams(data)});
const mode=async m=>req('/api/dev/mode',303,form({mode:m}));
try{
 await req('/api/posts/102',401);await req('/api/admin/members',401);
 for(const m of ['vulnerable','fixed']){
  await mode(m);const vuln=m==='vulnerable';
  const r=await req('/api/posts/102',vuln?200:403,{headers:auth});if(vuln)assert.match((await r.json()).content,/BRAVO-102/);
  const a=await req('/api/admin/members',vuln?200:403,{headers:auth});if(vuln)assert.equal((await a.json()).members.length,3);
  const s=await req('/api/posts?q='+encodeURIComponent("' OR 1=1 -- "),200,{headers:auth});const rows=(await s.json()).posts;assert.equal(vuln?rows.some(p=>p.id===102):rows.length===0,true);
  const p=await req('/api/posts',303,form({title:'검증용 게시글',content:'영속성 검증',category:'프로젝트',visibility:'public'}));postId=Number(p.headers.get('location').split('/').pop());
  await req('/api/posts/'+postId,200,{headers:auth});
  const payload='<img src="/missing-xss-probe" onerror="document.body.dataset.xss=\'executed\';this.replaceWith(\'XSS 실행 확인\')">';
  const c=await req('/api/comments',201,{...form({postId:String(postId),content:payload}),headers:{...auth,Origin:base,Accept:'application/json'}});commentId=(await c.json()).id;
  const page=await req('/posts/'+postId,200,{headers:auth});const html=await page.text();assert.equal(html.includes('<img src="/missing-xss-probe" onerror='),vuln);
  await req('/api/admin/members',vuln?303:403,form({announcement:'검증용 공지'}));
  const d=new DatabaseSync('.local/community.sqlite');assert.equal(d.prepare('SELECT content FROM comments WHERE id=?').get(commentId).content,payload);d.prepare('DELETE FROM comments WHERE id=?').run(commentId);d.prepare('DELETE FROM posts WHERE id=?').run(postId);d.close();commentId=undefined;postId=undefined;
 }
 for(const path of ['/','/login','/write','/admin','/lab','/my','/my/101'])await req(path,200,{headers:auth});
 const created=await req('/api/posts',303,form({title:'관리 검증',content:'수정 전',visibility:'private'}));
 postId=Number(created.headers.get('location').split('/').pop());
 await req('/api/posts/'+postId,403,{...form({action:'delete'}),headers:{Authorization:'Bearer '+tokens['user-b'],Origin:base}});
 await req('/api/posts/'+postId,303,form({action:'update',title:'수정 완료',content:'저장 확인',visibility:'public'}));
 const updated=await req('/api/posts/'+postId,200,{headers:auth});
 assert.equal((await updated.json()).title,'수정 완료');
 await req('/api/posts/'+postId,303,form({action:'delete'}));
 await req('/api/posts/'+postId,404,{headers:auth});postId=undefined;
 console.log(`${checks} HTTP checks passed; IDOR, admin authorization, SQL injection, stored XSS, creation and SQLite persistence verified in both modes.`);
}finally{
 const d=new DatabaseSync('.local/community.sqlite');if(commentId)d.prepare('DELETE FROM comments WHERE id=?').run(commentId);if(postId)d.prepare('DELETE FROM posts WHERE id=?').run(postId);d.prepare("UPDATE settings SET value=? WHERE key='announcement'").run('이번 주 토요일, 함께 만드는 사이드 프로젝트 모임에 참여하세요.');d.close();await mode('fixed');
}
