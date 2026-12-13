import {sameOrigin,validSession} from '../lib/admin-auth';
import {SPRING_KEY,initialSpringState,springValidation,type SpringState} from '../lib/spring-league';
import {z} from 'zod';
type SpringEnv={DB?:D1Database,ADMIN_PASSWORD?:string};
const slot=z.enum(['a1','a2','a3','a4','b1','b2','b3','b4']);
const pid=z.string().regex(/^sp_[a-zA-Z0-9-]{1,64}$/),score=z.number().int().min(0).max(99).nullable();
const schema=z.object({revision:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),data:z.object({
 teams:z.array(z.object({id:slot,name:z.string().trim().max(80)}).strict()).length(8),
 players:z.array(z.object({id:pid,registrationId:z.string().min(1).max(200),team:slot,name:z.string().max(100).optional(),grade:z.number().optional(),classSuffix:z.string().max(3).optional()}).strict()).max(1000),
 matches:z.array(z.object({id:z.string().max(10),sa:score,sb:score,pa:score,pb:score,goals:z.record(pid,z.number().int().min(0).max(99)),cards:z.record(pid,z.object({yellow:z.number().int().min(0).max(2),red:z.number().int().min(0).max(1)}).strict())}).strict()).length(16),
 drawOrder:z.object({A:z.array(slot).max(4),B:z.array(slot).max(4)}).strict(),
}).strict()}).strict();
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
function project(data:SpringState,admin:boolean):SpringState{return {...data,players:data.players.map(p=>{const player={...p};if(!admin)delete player.registrationId;return player;})};}
export async function handleSpringResults(request:Request,env:SpringEnv):Promise<Response|null>{
 if(new URL(request.url).pathname!=='/api/spring-league')return null;
 if(!['GET','PUT'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, PUT'}});
 if(!env.DB)return json({error:'Лига нәтижелері уақытша қолжетімсіз.'},503);
 const admin=await validSession(request.headers.get('cookie'),env.ADMIN_PASSWORD);
 if(request.method==='PUT'&&(!sameOrigin(request)||!admin))return json({error:'Нәтижені тек ұйымдастырушы өзгерте алады. Алдымен жүйеге кіріңіз.'},403);
 const current=await env.DB.prepare('SELECT data,revision FROM tournaments WHERE id=?').bind(SPRING_KEY).first<{data:string,revision:number}>();
 const before:SpringState=current?JSON.parse(current.data):initialSpringState();
 if(request.method==='GET')return json({data:project(before,admin),revision:current?.revision||0});
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON пішімі қажет.'},415);
 if(Number(request.headers.get('Content-Length')||0)>500000)return json({error:'Деректер тым үлкен.'},413);
 try{
  const raw=await request.text();if(raw.length>500000)return json({error:'Деректер тым үлкен.'},413);
  const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)return json({error:'Командалар, ойыншылар, есеп және карточка мәндерін тексеріңіз.'},400);
  const {revision,data:input}=parsed.data;if(revision!==(current?.revision||0))return json({error:'Басқа құрылғыда өзгеріс бар. Алдымен көшірмені жүктеп алып, деректерді жаңартыңыз.'},409);
  const rows=(await env.DB.prepare('SELECT id,name,grade,class_suffix AS classSuffix FROM registrations WHERE season=?').bind(SPRING_KEY).all<{id:string,name:string,grade:number,classSuffix:string}>()).results;
  const registrations=new Map(rows.map(r=>[r.id,r]));
  const players=[];for(const p of input.players){const r=registrations.get(p.registrationId);if(!r)return json({error:'Құрамға тек осы көктемгі маусымға тіркелген оқушы қосылады. Тізімді жаңартыңыз.'},400);players.push({id:p.id,registrationId:r.id,name:r.name,grade:r.grade,classSuffix:r.classSuffix,team:p.team});}
  const data:SpringState={...input,players};const error=springValidation(data,before);if(error)return json({error},400);
  const serialized=JSON.stringify(data);
  // Compare-and-swap, including the first save; autumn uses a different row.
  const saved=current?await env.DB.prepare('UPDATE tournaments SET data=?,revision=revision+1 WHERE id=? AND revision=?').bind(serialized,SPRING_KEY,revision).run():await env.DB.prepare('INSERT OR IGNORE INTO tournaments (id,data,revision) VALUES (?,?,1)').bind(SPRING_KEY,serialized).run();
  if(!saved.meta.changes)return json({error:'Деректер басқа құрылғыда сақталды. Көшірмені жүктеп алып, бетті жаңартыңыз.'},409);
  return json({data:project(data,true),revision:revision+1});
 }catch{return json({error:'Сақтау сәтсіз аяқталды. Қосылым мен енгізілген деректерді тексеріңіз.'},400);}
}
