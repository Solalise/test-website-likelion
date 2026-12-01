import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function localDevelopment() {
 return process.env.NODE_ENV === 'development' && process.env.VERCEL !== '1';
}
export function labEnabled() {
 return localDevelopment() || (process.env.VULNBOARD_LAB_ENABLED === 'true'
  && (process.env.VULNBOARD_LAB_ACCESS_KEY?.length ?? 0) >= 16
  && (process.env.VULNBOARD_SESSION_SECRET?.length ?? 0) >= 32);
}
// Local credentials are lazy and persistent. Hosted requests never touch .local.
let localCredentials: { secret:string; tokens:Record<string,string> } | undefined;
function credentials() {
 if(!localDevelopment()) throw new Error('Configure VULNBOARD_SESSION_SECRET and lab access settings.');
 if(localCredentials) return localCredentials;
 const directory=join(process.cwd(),'.local');
 mkdirSync(directory,{recursive:true});
 const secretFile=join(directory,'session-secret');
 if(!existsSync(secretFile)) writeFileSync(secretFile,randomBytes(48).toString('hex'),{mode:0o600,flag:'wx'});
 const tokenFile=join(directory,'tokens.json');
 if(!existsSync(tokenFile)) writeFileSync(tokenFile,JSON.stringify({'user-a':randomBytes(32).toString('hex'),'user-b':randomBytes(32).toString('hex')}),{mode:0o600,flag:'wx'});
 return localCredentials={secret:readFileSync(secretFile,'utf8'),tokens:JSON.parse(readFileSync(tokenFile,'utf8'))};
}
export function sessionSecret() {
 const secret=process.env.VULNBOARD_SESSION_SECRET;
 if(secret && secret.length>=32) return secret;
 return credentials().secret;
}
export function sign(value:string) { return createHmac('sha256',sessionSecret()).update(value).digest('hex'); }
export function equal(a:string,b:string) {
 const left=Buffer.from(a),right=Buffer.from(b);
 return left.length===right.length && timingSafeEqual(left,right);
}
export function testTokens():Record<string,string> {
 if(localDevelopment()) return credentials().tokens;
 return {'user-a':process.env.VULNBOARD_USER_A_TOKEN??'','user-b':process.env.VULNBOARD_USER_B_TOKEN??''};
}
export function appOrigin(request:Request) {
 if(process.env.VULNBOARD_APP_ORIGIN) return new URL(process.env.VULNBOARD_APP_ORIGIN).origin;
 if(process.env.VERCEL==='1' && process.env.VERCEL_URL) return new URL('https://'+process.env.VERCEL_URL).origin;
 if(localDevelopment()) {
  const url=new URL(request.url);
  if(['127.0.0.1','localhost','[::1]'].includes(url.hostname)) return url.origin;
 }
 return null;
}
