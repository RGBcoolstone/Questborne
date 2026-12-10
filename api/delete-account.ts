import { adminServices } from './_lib/admin.js';

type Req={method?:string;headers?:Record<string,string|string[]|undefined>;body?:unknown};
type Res={status(code:number):Res;setHeader(name:string,value:string):void;json(body:unknown):void};
const cookieName=()=>process.env.NODE_ENV==='production'?'__Host-qb_session':'qb_session';
function readCookie(req:Req){const raw=req.headers?.cookie;if(typeof raw!=='string')return '';const part=raw.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName()+'='));return part?part.slice(cookieName().length+1):'';}
function sameOrigin(req:Req){const origin=req.headers?.origin;const host=req.headers?.['x-forwarded-host']||req.headers?.host;if(typeof origin!=='string'||typeof host!=='string')return false;try{const u=new URL(origin);return u.host.toLowerCase()===host.toLowerCase()&&(process.env.NODE_ENV!=='production'||u.protocol==='https:');}catch{return false;}}
export default async function handler(req:Req,res:Res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed.'});
  if(!sameOrigin(req))return res.status(403).json({error:'Cross-origin request blocked.'});
  const body=req.body as {idToken?:unknown}|undefined;
  if(typeof body?.idToken!=='string'||body.idToken.length>10000)return res.status(400).json({error:'A valid fresh sign-in token is required.'});
  try{
    const {auth,db}=adminServices();
    const decoded=await auth.verifyIdToken(body.idToken,true);
    if(Date.now()/1000-decoded.auth_time>5*60)return res.status(401).json({error:'Recent identity verification is required. Please verify again.'});
    const cookie=readCookie(req);
    if(!cookie) return res.status(401).json({error:'Your secure session has expired. Sign in again.'});
    const session=await auth.verifySessionCookie(cookie,true);
    if(session.uid!==decoded.uid)return res.status(403).json({error:'Account/session mismatch.'});
    await db.collection('users').doc(decoded.uid).delete();
    await auth.revokeRefreshTokens(decoded.uid);
    await auth.deleteUser(decoded.uid);
    const secure=process.env.NODE_ENV==='production'?'; Secure':'';
    res.setHeader('Set-Cookie',cookieName()+'=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'+secure);
    return res.status(200).json({deleted:true});
  }catch(error){
    console.error('Questborne account deletion failed:',error);
    return res.status(500).json({error:'Account deletion could not be completed. Your account may still exist; contact support if this persists.'});
  }
}
