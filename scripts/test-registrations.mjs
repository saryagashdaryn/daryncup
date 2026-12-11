import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {issueSession} from '../lib/admin-auth.ts';

const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('migrations/0001_tournaments.sql','utf8'));
sql.prepare('INSERT INTO tournaments (id,data,revision) VALUES (?,?,?)').run('daryn','{"preserved":true}',14);
sql.exec(readFileSync('migrations/0002_spring_registrations.sql','utf8'));
const DB={prepare(query){return {bind(...args){const stmt=sql.prepare(query);return {
 async first(){return stmt.get(...args)||null},async all(){return {results:stmt.all(...args)}},
 async run(){return {meta:{changes:stmt.run(...args).changes}}}
}}}}};
const source=readFileSync('worker/registrations.ts','utf8').replace("'../lib/admin-auth'",JSON.stringify(new URL('../lib/admin-auth.ts',import.meta.url).href));
const {handleRegistrations,parseRegistration}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const secret='test-only-organizer-password-45';
const env={DB,ADMIN_PASSWORD:secret};
const base={name:'Аманжол Дастан',grade:9,classSuffix:'ә'};
const req=(value=base,origin='https://cup.example',ip='192.0.2.8')=>new Request('https://cup.example/api/registrations',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify(value)});
assert.equal(await handleRegistrations(new Request('https://cup.example/api/state'),env),null);
for(const grade of [6,11,0,7.5,'7',null])assert.equal((await handleRegistrations(req({...base,grade}),env)).status,400);
for(const grade of [7,8,9,10])assert.ok(parseRegistration({...base,grade}));
assert.equal((await handleRegistrations(req({...base,name:'<script>alert(1)</script>'}),env)).status,400);
assert.equal((await handleRegistrations(req({...base,website:'spam'}),env)).status,400);
assert.equal((await handleRegistrations(req(base,'https://other.example'),env)).status,403);
assert.equal((await handleRegistrations(req(),{})).status,503);
assert.equal((await handleRegistrations(req({...base,name:'x'.repeat(5000)}),env)).status,413);
assert.equal((await handleRegistrations(req(),env)).status,201);
// Duplicate normalization also spans requests without any visitor account/cookie.
assert.equal((await handleRegistrations(req({...base,name:'  АМАНЖОЛ   ДАСТАН  ',classSuffix:'Ә'}),env)).status,409);
const saved=sql.prepare('SELECT * FROM registrations').get();assert.equal(saved.class_suffix,'Ә');assert.equal(saved.grade,9);assert.equal(saved.team,'');
let response=await handleRegistrations(new Request('https://cup.example/api/registrations'),env);
const publicData=await response.json();assert.deepEqual(publicData.counts,[{grade:9,count:1}]);assert.deepEqual(publicData.registrations,[{name:base.name,grade:9,classSuffix:'Ә'}]);
assert.deepEqual(Object.keys(publicData.registrations[0]).sort(),['classSuffix','grade','name']);
response=await handleRegistrations(new Request('https://cup.example/api/registrations',{headers:{cookie:'__Host-daryn-admin=tampered'}}),env);assert.deepEqual((await response.json()).registrations,publicData.registrations);
response=await handleRegistrations(new Request('https://cup.example/api/registrations'),{DB});assert.deepEqual((await response.json()).registrations,publicData.registrations);
const token=await issueSession(secret);
response=await handleRegistrations(new Request('https://cup.example/api/registrations',{headers:{cookie:'__Host-daryn-admin='+token}}),env);
const adminData=await response.json();assert.equal(adminData.registrations.length,1);assert.equal(adminData.registrations[0].name,base.name);assert.equal('name_key' in adminData.registrations[0],false);
assert.equal(adminData.registrations[0].id,saved.id);assert.equal(adminData.registrations[0].createdAt,saved.created_at);
// Independent browser sessions use the same shared database rather than localStorage.
const responses=await Promise.all([handleRegistrations(req({...base,name:'Екінші Оқушы',grade:7}),env),handleRegistrations(req({...base,name:'Екінші Оқушы',grade:7}),env)]);
assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
response=await handleRegistrations(new Request('https://cup.example/api/registrations'),{DB});
const updated=await response.json();assert.equal(updated.registrations.length,2);assert.equal(updated.registrations[0].grade,7);assert.equal(updated.counts.reduce((n,r)=>n+r.count,0),updated.registrations.length);
for(const row of updated.registrations)assert.deepEqual(Object.keys(row).sort(),['classSuffix','grade','name']);
const expiry=Math.floor(Date.now()/1000)+1800;
sql.prepare('UPDATE registration_attempts SET attempts=100,expires=?').run(expiry);
assert.equal((await handleRegistrations(req({...base,name:'Үшінші Оқушы'}),env)).status,429);
assert.equal(sql.prepare('SELECT data FROM tournaments WHERE id=?').get('daryn').data,'{"preserved":true}');
assert.equal(sql.prepare('SELECT revision FROM tournaments WHERE id=?').get('daryn').revision,14);
console.log('PASS: public names and classes without login or configured password, organizer-only metadata, refreshed list, anonymous registration, validation, normalized duplicates, concurrent submissions, origin checks, shared rate limit and preserved autumn results.');
