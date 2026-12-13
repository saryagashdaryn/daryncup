import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {issueSession} from '../lib/admin-auth.ts';
import {initialSpringState,SPRING_FIXTURES,springStandings,springQualified,springParticipants,springScorers,springChampion,emptySpringResult,springFair} from '../lib/spring-league.ts';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('migrations/0001_tournaments.sql','utf8'));sql.exec(readFileSync('migrations/0002_spring_registrations.sql','utf8'));
sql.prepare('INSERT INTO tournaments (id,data,revision) VALUES (?,?,?)').run('daryn','{"autumn":"preserved"}',14);
const DB={prepare(query){return {bind(...args){const stmt=sql.prepare(query);return {async first(){return stmt.get(...args)||null},async all(){return {results:stmt.all(...args)}},async run(){return {meta:{changes:stmt.run(...args).changes}}}}}}}};
let source=readFileSync('worker/spring-results.ts','utf8');
for(const name of ['admin-auth','spring-league'])source=source.replace(`'../lib/${name}'`,JSON.stringify(new URL(`../lib/${name}.ts`,import.meta.url).href));
source=source.replace("'zod'",JSON.stringify(import.meta.resolve('zod')));
const {handleSpringResults}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const secret='spring-test-secret-only-123456';const env={DB,ADMIN_PASSWORD:secret},cookie='__Host-daryn-admin='+await issueSession(secret);
const get=(cookieValue)=>new Request('https://cup.example/api/spring-league',{headers:cookieValue?{cookie:cookieValue}:{}});
const put=(data,revision,cookieValue=cookie,origin='https://cup.example')=>new Request('https://cup.example/api/spring-league',{method:'PUT',headers:{cookie:cookieValue,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({data,revision})});
const read=async(admin=true)=>(await handleSpringResults(get(admin?cookie:undefined),env)).json();
assert.equal(await handleSpringResults(new Request('https://cup.example/api/state'),env),null);
assert.equal((await handleSpringResults(get(),{})).status,503);
let x=await read(false);assert.equal(x.revision,0);assert.equal(x.data.teams.length,8);assert(x.data.teams.every(t=>!t.name));assert.equal(x.data.players.length,0);assert(x.data.matches.every(m=>m.sa===null&&m.sb===null));assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM tournaments').get().n,1);
let data=initialSpringState();data.teams.forEach(t=>t.name='Команда '+t.id.toUpperCase());
for(const [i,t] of data.teams.entries()){
 const id='reg-'+t.id;sql.prepare('INSERT INTO registrations VALUES (?,?,?,?,?,?,?,?)').run(id,'spring-2027','Оқушы '+t.id,id,7+i%4,i%2?'Ә':'А','','2026-12-13T00:00:00Z');
 data.players.push({id:'sp_'+t.id,registrationId:id,name:'Жалған клиент атауы',grade:1,classSuffix:'?',team:t.id});
}
assert.equal((await handleSpringResults(put(data,0,''),env)).status,403);
assert.equal((await handleSpringResults(put(data,0,'__Host-daryn-admin=tampered'),env)).status,403);
assert.equal((await handleSpringResults(put(data,0,cookie,'https://evil.example'),env)).status,403);
const expired='__Host-daryn-admin='+await issueSession(secret,Date.now()-9*3600*1000);assert.equal((await handleSpringResults(put(data,0,expired),env)).status,403);
assert.equal((await handleSpringResults(new Request('https://cup.example/api/spring-league',{method:'POST'}),env)).status,405);
assert.equal((await handleSpringResults(put(data,0),env)).status,200);x=await read();assert.equal(x.revision,1);data=x.data;assert.equal(data.players[0].name,'Оқушы a1');assert.equal(data.players[0].grade,7);
const concurrent=await Promise.all([handleSpringResults(put(data,1),env),handleSpringResults(put(data,1),env)]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);x=await read();assert.equal(x.revision,2);data=x.data;
assert.equal((await handleSpringResults(put(data,1),env)).status,409);
for(const mutate of [
 d=>{d.players[0].registrationId='unknown'},d=>{d.players[1].registrationId=d.players[0].registrationId},d=>{d.matches[0].sa=-1;d.matches[0].sb=0},d=>{d.matches[0].sa=1;d.matches[0].sb=null},d=>{d.matches[0].sa=0;d.matches[0].sb=0;d.matches[0].goals.sp_a1=1},d=>{d.matches[0].sa=1;d.matches[0].sb=0;d.matches[0].goals.sp_a3=1},d=>{d.matches[0].sa=1;d.matches[0].sb=0;d.matches[0].pa=3;d.matches[0].pb=2},d=>{d.matches[1].id=d.matches[0].id},d=>{d.matches[12].sa=1;d.matches[12].sb=0},d=>{d.drawOrder.A=['a1','a1','a3','a4']}
]){const bad=structuredClone(data);mutate(bad);assert.equal((await handleSpringResults(put(bad,2),env)).status,400);}
for(const f of SPRING_FIXTURES.filter(f=>f.stage==='group')){const m=data.matches.find(m=>m.id===f.id);m.sa=1;m.sb=0;m.goals['sp_'+f.a]=1;}
assert.deepEqual(springQualified(data,'A'),['a1','a2']);assert.deepEqual(springQualified(data,'B'),['b1','b2']);
assert.deepEqual(springStandings(data,'A').map(t=>t.points),[9,6,3,0]);
let p=springParticipants(data);assert.deepEqual(p.sf1,{a:'a1',b:'b2'});assert.deepEqual(p.sf2,{a:'b1',b:'a2'});
Object.assign(data.matches.find(m=>m.id==='sf1'),{sa:2,sb:2,pa:4,pb:3,goals:{sp_a1:2,sp_b2:2}});
Object.assign(data.matches.find(m=>m.id==='sf2'),{sa:0,sb:1,goals:{sp_a2:1}});
p=springParticipants(data);assert.deepEqual(p.final,{a:'a1',b:'a2'});assert.deepEqual(p.third,{a:'b2',b:'b1'});
Object.assign(data.matches.find(m=>m.id==='third'),{sa:0,sb:1,goals:{sp_b1:1}});
Object.assign(data.matches.find(m=>m.id==='final'),{sa:1,sb:1,pa:5,pb:4,goals:{sp_a1:1,sp_a2:1}});
assert.equal(springChampion(data),'a1');assert.equal(springScorers(data).find(p=>p.id==='sp_a1').total,6);assert.deepEqual(springStandings(data,'A').map(t=>t.points),[9,6,3,0]);
assert.equal((await handleSpringResults(put(data,2),env)).status,200);x=await read(false);assert.equal(x.revision,3);assert.equal(springChampion(x.data),'a1');assert(x.data.players.every(p=>!('registrationId' in p)));assert(!JSON.stringify(x.data).includes('reg-a1'));
data=(await read()).data;const invalid=structuredClone(data);invalid.matches.find(m=>m.id==='final').pb=5;assert.equal((await handleSpringResults(put(invalid,3),env)).status,400);
const changed=structuredClone(data),g1=changed.matches.find(m=>m.id==='g1');Object.assign(g1,{sa:0,sb:5,goals:{sp_a2:5}});assert.equal((await handleSpringResults(put(changed,3),env)).status,400);
for(const id of ['sf1','sf2','third','final'])Object.assign(changed.matches.find(m=>m.id===id),emptySpringResult(id));
assert.equal((await handleSpringResults(put(changed,3),env)).status,200);assert.equal(springChampion((await read()).data),undefined);
const tied=initialSpringState();tied.teams.forEach(t=>t.name=t.id);for(const m of tied.matches.slice(0,12)){m.sa=0;m.sb=0;}
assert.deepEqual(springQualified(tied,'A'),[]);assert.equal(springParticipants(tied).sf1.a,undefined);
tied.drawOrder.A=['a4','a2','a1','a3'];tied.drawOrder.B=['b3','b1','b4','b2'];assert.deepEqual(springQualified(tied,'A'),['a4','a2']);assert.deepEqual(springParticipants(tied).sf1,{a:'a4',b:'b1'});
assert.equal(springFair({yellow:2,red:1}),3);assert.equal(springFair({yellow:1,red:1}),4);
assert.equal(sql.prepare('SELECT data FROM tournaments WHERE id=?').get('daryn').data,'{"autumn":"preserved"}');assert.equal(sql.prepare('SELECT revision FROM tournaments WHERE id=?').get('daryn').revision,14);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM registrations').get().n,8);
console.log('PASS: spring standings, scorer totals excluding shootouts, explicit tied-place draw, automatic playoffs, session/origin protection, canonical registered rosters, concurrent saves, stale playoff protection, private registration IDs, empty public defaults and preserved autumn/registration data.');
