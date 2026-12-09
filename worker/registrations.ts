import {sameOrigin,validSession} from '../lib/admin-auth';

export const SPRING_SEASON='spring-2027';
type RegistrationEnv={DB?:D1Database,ADMIN_PASSWORD?:string};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export function parseRegistration(value:unknown){
 if(!value||typeof value!=='object')return null;
 const x=value as Record<string,unknown>;
 if(typeof x.name!=='string'||typeof x.grade!=='number'||typeof x.classSuffix!=='string'||typeof x.team!=='string')return null;
 const name=x.name.normalize('NFKC').replace(/\s+/gu,' ').trim();
 const classSuffix=x.classSuffix.normalize('NFKC').trim().toUpperCase();
 const team=x.team.normalize('NFKC').replace(/\s+/gu,' ').trim();
 if(name.length<3||name.length>100||!/^\p{L}[\p{L}\p{M} .’'\-]+$/u.test(name)||![7,8,9,10].includes(x.grade)||!/^\p{L}{0,3}$/u.test(classSuffix)||team.length>80||/[\p{Cc}\p{Cf}<>]/u.test(team))return null;
 if(x.website)return null;
 return {name,nameKey:name.toLocaleLowerCase('kk-KZ'),grade:x.grade,classSuffix,team};
}
export async function handleRegistrations(request:Request,env:RegistrationEnv):Promise<Response|null>{
 if(new URL(request.url).pathname!=='/api/registrations')return null;
 if(!['GET','POST'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, POST'}});
 if(!env.DB)return json({error:'Тіркелу уақытша қолжетімсіз. Кейін қайталаңыз.'},503);
 if(request.method==='GET'){
  const counts=await env.DB.prepare('SELECT grade, COUNT(*) AS count FROM registrations WHERE season=? GROUP BY grade ORDER BY grade').bind(SPRING_SEASON).all<{grade:number,count:number}>();
  const canEdit=await validSession(request.headers.get('cookie'),env.ADMIN_PASSWORD);
  const registrations=canEdit?(await env.DB.prepare('SELECT id,name,grade,class_suffix AS classSuffix,team,created_at AS createdAt FROM registrations WHERE season=? ORDER BY grade,class_suffix,name').bind(SPRING_SEASON).all()).results:undefined;
  return json({counts:counts.results,registrations});
 }
 if(!sameOrigin(request))return json({error:'Сұрау көзі жарамсыз.'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Сұрау пішімі жарамсыз.'},415);
 if(Number(request.headers.get('Content-Length')||0)>4096)return json({error:'Сұрау тым үлкен.'},413);
 let input;
 try{const raw=await request.text();if(raw.length>4096)return json({error:'Сұрау тым үлкен.'},413);input=parseRegistration(JSON.parse(raw));}catch{return json({error:'Тіркелу деректерін тексеріңіз.'},400);}
 if(!input)return json({error:'Аты-жөніңізді және 7–10 аралығындағы сыныпты дұрыс көрсетіңіз.'},400);
 const now=Math.floor(Date.now()/1000);
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(request.headers.get('CF-Connecting-IP')||'unknown'));
 const bucket=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')+':'+Math.floor(now/900);
 // A school can share one network. Keep the limit generous and shared across isolates.
 const attempt=await env.DB.prepare('INSERT INTO registration_attempts (bucket,attempts,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(bucket,now+1800).first<{attempts:number}>();
 await env.DB.prepare('DELETE FROM registration_attempts WHERE expires < ?').bind(now).run();
 if(!attempt||attempt.attempts>100)return json({error:'Тым көп сұрау жіберілді. 15 минуттан кейін қайталаңыз.'},429);
 const result=await env.DB.prepare('INSERT OR IGNORE INTO registrations (id,season,name,name_key,grade,class_suffix,team,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),SPRING_SEASON,input.name,input.nameKey,input.grade,input.classSuffix,input.team,new Date().toISOString()).run();
 if(!result.meta.changes)return json({error:'Осы аты-жөн мен сынып бойынша өтінім бұрын тіркелген.'},409);
 return json({message:'Көктемгі маусымға сәтті тіркелдіңіз!'},201);
}
