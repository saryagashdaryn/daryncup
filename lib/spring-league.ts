export const SPRING_KEY='spring-2027';
export const SPRING_SLOTS=['a1','a2','a3','a4','b1','b2','b3','b4'] as const;
export type SpringTeam={id:string,name:string};
export type SpringPlayer={id:string,registrationId?:string,name:string,grade:number,classSuffix:string,team:string};
export type SpringResult={id:string,sa:number|null,sb:number|null,pa:number|null,pb:number|null,goals:Record<string,number>,cards:Record<string,{yellow:number,red:number}>};
export type SpringState={teams:SpringTeam[],players:SpringPlayer[],matches:SpringResult[],drawOrder:{A:string[],B:string[]}};
export type SpringFixture={id:string,number:number,date:string,time:string,stage:'group'|'semi'|'third'|'final',group?:'A'|'B',a?:string,b?:string,labelA:string,labelB:string};
const pairs=[[1,2],[3,4],[1,3],[2,4],[1,4],[2,3]];
const dates=['2027-03-02','2027-03-04','2027-03-09','2027-03-11','2027-03-16','2027-03-18'];
export const SPRING_FIXTURES:SpringFixture[]=[
 ...pairs.flatMap(([a,b],round)=>(['A','B'] as const).map((group,i)=>({id:`g${round*2+i+1}`,number:round*2+i+1,date:dates[round],time:i?'16:50':'16:30',stage:'group' as const,group,a:group.toLowerCase()+a,b:group.toLowerCase()+b,labelA:`${group}-${a}`,labelB:`${group}-${b}`}))),
 {id:'sf1',number:13,date:'2027-03-30',time:'16:30',stage:'semi',labelA:'A тобының 1-орны',labelB:'B тобының 2-орны'},
 {id:'sf2',number:14,date:'2027-03-30',time:'16:50',stage:'semi',labelA:'B тобының 1-орны',labelB:'A тобының 2-орны'},
 {id:'third',number:15,date:'2027-04-01',time:'16:30',stage:'third',labelA:'ЖФ-1 жеңілгені',labelB:'ЖФ-2 жеңілгені'},
 {id:'final',number:16,date:'2027-04-01',time:'16:50',stage:'final',labelA:'ЖФ-1 жеңімпазы',labelB:'ЖФ-2 жеңімпазы'},
];
export function emptySpringResult(id:string):SpringResult{return {id,sa:null,sb:null,pa:null,pb:null,goals:{},cards:{}};}
export function initialSpringState():SpringState{return {teams:SPRING_SLOTS.map(id=>({id,name:''})),players:[],matches:SPRING_FIXTURES.map(f=>emptySpringResult(f.id)),drawOrder:{A:[],B:[]}};}
export function springDone(m:SpringResult|undefined){return !!m&&m.sa!==null&&m.sb!==null;}
export function springName(d:SpringState,id:string|undefined,fallback='Команда анықталмады'){return d.teams.find(t=>t.id===id)?.name|| (id?`${id[0].toUpperCase()}-${id[1]}`:fallback);}
export function springFair(c:{yellow:number,red:number}|undefined){if(!c)return 0;return c.red||c.yellow===2?3+(c.yellow===2?0:c.yellow):c.yellow;}
export type SpringStanding={id:string,name:string,played:number,wins:number,draws:number,losses:number,gf:number,ga:number,points:number,fair:number,miniPoints:number,miniGD:number,miniGF:number,pendingDraw:boolean};
function coreCompare(a:SpringStanding,b:SpringStanding){return b.points-a.points||b.miniPoints-a.miniPoints||b.miniGD-a.miniGD||b.miniGF-a.miniGF||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.fair-b.fair;}
export function springStandings(d:SpringState,group:'A'|'B'){
 const rows:SpringStanding[]=d.teams.filter(t=>t.id.startsWith(group.toLowerCase())).map(t=>({...t,played:0,wins:0,draws:0,losses:0,gf:0,ga:0,points:0,fair:0,miniPoints:0,miniGD:0,miniGF:0,pendingDraw:false}));
 const games=SPRING_FIXTURES.filter(f=>f.group===group).map(f=>({f,m:d.matches.find(m=>m.id===f.id)!})).filter(x=>springDone(x.m));
 for(const {f,m} of games){const a=rows.find(r=>r.id===f.a)!,b=rows.find(r=>r.id===f.b)!,sa=m.sa!,sb=m.sb!;a.played++;b.played++;a.gf+=sa;a.ga+=sb;b.gf+=sb;b.ga+=sa;if(sa>sb){a.wins++;b.losses++;a.points+=3}else if(sa<sb){b.wins++;a.losses++;b.points+=3}else{a.draws++;b.draws++;a.points++;b.points++}for(const p of d.players){const r=rows.find(r=>r.id===p.team);if(r)r.fair+=springFair(m.cards[p.id]);}}
 for(const row of rows){const equal=new Set(rows.filter(r=>r.points===row.points).map(r=>r.id));for(const {f,m} of games){if(!equal.has(f.a!)||!equal.has(f.b!))continue;const home=f.a===row.id,away=f.b===row.id;if(!home&&!away)continue;const gf=home?m.sa!:m.sb!,ga=home?m.sb!:m.sa!;row.miniPoints+=gf>ga?3:gf===ga?1:0;row.miniGD+=gf-ga;row.miniGF+=gf;}}
 const draw=d.drawOrder[group];const hasDraw=draw.length===4&&new Set(draw).size===4&&rows.every(r=>draw.includes(r.id));
 for(const row of rows)row.pendingDraw=!hasDraw&&rows.some(r=>r.id!==row.id&&coreCompare(row,r)===0);
 return rows.sort((a,b)=>coreCompare(a,b)||(hasDraw?draw.indexOf(a.id)-draw.indexOf(b.id):a.id.localeCompare(b.id)));
}
export function springQualified(d:SpringState,group:'A'|'B'){
 const rows=springStandings(d,group),complete=SPRING_FIXTURES.filter(f=>f.group===group).every(f=>springDone(d.matches.find(m=>m.id===f.id)));
 return complete&&!rows.slice(0,2).some(r=>r.pendingDraw)?rows.slice(0,2).map(r=>r.id):[];
}
export function springParticipants(d:SpringState){
 const a=springQualified(d,'A'),b=springQualified(d,'B');
 const result:Record<string,{a?:string,b?:string}>={};
 for(const f of SPRING_FIXTURES.filter(f=>f.stage==='group'))result[f.id]={a:f.a,b:f.b};
 result.sf1={a:a[0],b:b[1]};result.sf2={a:b[0],b:a[1]};
 function outcome(id:string){const m=d.matches.find(m=>m.id===id),p=result[id];if(!springDone(m)||!p.a||!p.b)return {};const home=m!.sa!==m!.sb?m!.sa!>m!.sb!:m!.pa!==null&&m!.pb!==null&&m!.pa!==m!.pb?m!.pa!>m!.pb!:null;if(home===null)return {};return {winner:home?p.a:p.b,loser:home?p.b:p.a};}
 const x=outcome('sf1'),y=outcome('sf2');result.third={a:x.loser,b:y.loser};result.final={a:x.winner,b:y.winner};return result;
}
export function springScorers(d:SpringState){return d.players.map(p=>({...p,total:d.matches.filter(springDone).reduce((sum,m)=>sum+(m.goals[p.id]||0),0)})).filter(p=>p.total>0).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'kk'));}
export function springChampion(d:SpringState){const f=d.matches.find(m=>m.id==='final'),p=springParticipants(d).final;if(!springDone(f)||!p.a||!p.b)return;return f!.sa===f!.sb?(f!.pa!>f!.pb!?p.a:p.b):f!.sa!>f!.sb!?p.a:p.b;}
export function springResultHasData(m:SpringResult){return m.sa!==null||m.sb!==null||Object.values(m.goals).some(Boolean)||Object.values(m.cards).some(c=>c.yellow||c.red);}
export function springValidation(d:SpringState,before?:SpringState):string|null{
 const teams=new Set(SPRING_SLOTS),players=new Map(d.players.map(p=>[p.id,p]));
 if(d.teams.length!==8||new Set(d.teams.map(t=>t.id)).size!==8||d.teams.some(t=>!teams.has(t.id as typeof SPRING_SLOTS[number])))return 'A және B топтарында төрт командадан болуы керек.';
 const names=d.teams.map(t=>t.name.toLocaleLowerCase('kk').trim()).filter(Boolean);if(new Set(names).size!==names.length)return 'Команда атаулары қайталанбауы керек.';
 if(players.size!==d.players.length||new Set(d.players.map(p=>p.registrationId)).size!==d.players.length)return 'Оқушы бір командада ғана ойнай алады.';
 if(d.players.some(p=>!teams.has(p.team as typeof SPRING_SLOTS[number])))return 'Ойыншының командасын тексеріңіз.';
 if(d.matches.length!==16||new Set(d.matches.map(m=>m.id)).size!==16||d.matches.some(m=>!SPRING_FIXTURES.some(f=>f.id===m.id)))return '16 матчтың толық тізімі қажет.';
 for(const g of ['A','B'] as const){const a=d.drawOrder[g];if(a.length&&(a.length!==4||new Set(a).size!==4||a.some(id=>!d.teams.some(t=>t.id===id&&id.startsWith(g.toLowerCase())))))return 'Жеребе тәртібінде топтың төрт командасы бір реттен болуы керек.';}
 const resolved=springParticipants(d),old=before?springParticipants(before):null;
 for(const m of d.matches){const f=SPRING_FIXTURES.find(f=>f.id===m.id)!,p=resolved[m.id];
  if((m.sa===null)!==(m.sb===null))return 'Екі команданың есебін де енгізіңіз немесе екеуін де бос қалдырыңыз.';
  if(f.stage!=='group'&&old&&(old[m.id].a!==p.a||old[m.id].b!==p.b)&&before?.matches.some(x=>x.id===m.id&&springResultHasData(x))&&springResultHasData(m))return 'Плей-офф жұбы өзгерді. Алдымен осы матч пен оған тәуелді матчтардың ескі нәтижесін тазалап сақтаңыз.';
  if(springResultHasData(m)&&(!p.a||!p.b))return 'Алдымен топтық кезеңді аяқтап, тең орындар болса жеребе тәртібін бекітіңіз.';
  if(springDone(m)&&(!d.teams.find(t=>t.id===p.a)?.name||!d.teams.find(t=>t.id===p.b)?.name))return 'Есеп енгізу алдында екі команданың атауын бекітіңіз.';
  if(f.stage==='group'&&(m.pa!==null||m.pb!==null))return 'Топтық ойында пенальти сериясы қолданылмайды.';
  if(f.stage!=='group'&&springDone(m)&&m.sa===m.sb&&(m.pa===null||m.pb===null||m.pa===m.pb))return 'Тең плей-офф есебінде жеңімпазды анықтайтын пенальти сериясын енгізіңіз.';
  if((!springDone(m)||m.sa!==m.sb)&&(m.pa!==null||m.pb!==null))return 'Пенальти сериясы тек тең аяқталған плей-офф матчына енгізіледі.';
  for(const pid of new Set([...Object.keys(m.goals),...Object.keys(m.cards)])){const player=players.get(pid);if(!player||![p.a,p.b].includes(player.team))return 'Голдар мен карточкалар осы матчқа қатысқан командалардың ойыншыларына ғана жазылады.';}
  if(!springDone(m)&&(Object.values(m.goals).some(Boolean)||Object.values(m.cards).some(c=>c.yellow||c.red)))return 'Гол мен карточкаларды енгізу үшін матч есебін толтырыңыз.';
  for(const tid of [p.a,p.b])if(tid){const goals=d.players.filter(p=>p.team===tid).reduce((s,p)=>s+(m.goals[p.id]||0),0);if(goals>(tid===p.a?m.sa??0:m.sb??0))return 'Гол авторларының саны команда есебінен аспауы керек. Пенальти сериясы бөлек есептеледі.';}
 }
 return null;
}
