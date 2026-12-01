import { DatabaseUnavailable } from './database';

export function withApiErrors<T extends unknown[]>(handler:(...args:T)=>Promise<Response>) {
 return async(...args:T):Promise<Response>=>{
  try {return await handler(...args);}
  catch(error) {
   if(error instanceof DatabaseUnavailable) return Response.json({error:error.message,code:'DATABASE_UNAVAILABLE'},{status:503,headers:{'Cache-Control':'no-store'}});
   return Response.json({error:'요청을 처리하지 못했습니다. 잠시 후 다시 시도해주세요.'},{status:500});
  }
 };
}
