import { createHmac, timingSafeEqual } from 'node:crypto';

export function localDevelopment() {return process.env.NODE_ENV==='development'&&process.env.VERCEL!=='1';}
export function labEnabled() {
 return localDevelopment()||(process.env.VULNBOARD_LAB_ENABLED==='true'
  && (process.env.VULNBOARD_LAB_ACCESS_KEY?.length??0)>=16
  && (process.env.VULNBOARD_SESSION_SECRET?.length??0)>=32);
}
export function sessionSecret() {
 const secret=process.env.VULNBOARD_SESSION_SECRET;
 if(secret&&secret.length>=32) return secret;
 if(localDevelopment()) return 'local-development-only-session-secret';
 throw new Error('Configure VULNBOARD_SESSION_SECRET (32+ characters).');
}
export function sign(value:string) {return createHmac('sha256',sessionSecret()).update(value).digest('hex');}
export function equal(a:string,b:string) {
 const left=Buffer.from(a),right=Buffer.from(b);
 return left.length===right.length&&timingSafeEqual(left,right);
}
export function testTokens():Record<string,string> {
 return {'user-a':process.env.VULNBOARD_USER_A_TOKEN??'','user-b':process.env.VULNBOARD_USER_B_TOKEN??''};
}
// Use the actual request host so Vercel preview and production aliases both work.
// Never use an arbitrary Origin or forwarded host as a redirect destination.
export function appOrigin(request:Request) {
 const url=new URL(request.url);
 const host=request.headers.get('host');
 if(host) {
  try {
   const parsed=new URL('http://'+host);
   if(parsed.host===host && !parsed.username && !parsed.password) {
    const loopback=['127.0.0.1','localhost','[::1]'].includes(parsed.hostname);
    if(loopback) return url.protocol+'//'+host;
    if(process.env.VERCEL==='1') return 'https://'+host;
    if(url.protocol==='https:') return 'https://'+host;
   }
  } catch {return null;}
 }
 if(url.protocol==='https:'||['127.0.0.1','localhost','[::1]'].includes(url.hostname)) return url.origin;
 if(process.env.VULNBOARD_APP_ORIGIN) return new URL(process.env.VULNBOARD_APP_ORIGIN).origin;
 return null;
}
