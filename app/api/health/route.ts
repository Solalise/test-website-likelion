import { databaseState } from '../../../lib/database';
export const dynamic='force-dynamic';
export async function GET() {
 const database=await databaseState();
 return Response.json({status:database==='connected'?'ready':'setup-required',database},{headers:{'Cache-Control':'no-store'}});
}
