'use client';

import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {Trophy,CheckCircle2,Users,Leaf,Download,RefreshCw,CalendarDays,Clock,ShieldCheck} from 'lucide-react';
import Dashboard from './dashboard';
import SpringResults from './spring-results';

type Registration={id?:string,name:string,grade:number,classSuffix:string,createdAt?:string};
type Summary={counts:{grade:number,count:number}[],registrations?:Registration[]};
const grades=[7,8,9,10];
const springSchedule=[
 {date:'2027-03-02',label:'2 наурыз',day:'Сейсенбі',first:'A-1 — A-2',second:'B-1 — B-2'},
 {date:'2027-03-04',label:'4 наурыз',day:'Бейсенбі',first:'A-3 — A-4',second:'B-3 — B-4'},
 {date:'2027-03-09',label:'9 наурыз',day:'Сейсенбі',first:'A-1 — A-3',second:'B-1 — B-3'},
 {date:'2027-03-11',label:'11 наурыз',day:'Бейсенбі',first:'A-2 — A-4',second:'B-2 — B-4'},
 {date:'2027-03-16',label:'16 наурыз',day:'Сейсенбі',first:'A-1 — A-4',second:'B-1 — B-4'},
 {date:'2027-03-18',label:'18 наурыз',day:'Бейсенбі',first:'A-2 — A-3',second:'B-2 — B-3'},
 {date:'2027-03-30',label:'30 наурыз',day:'Сейсенбі',first:'ЖФ-1: A1 — B2',second:'ЖФ-2: B1 — A2'},
 {date:'2027-04-01',label:'1 сәуір',day:'Бейсенбі',first:'III орын: ЖФ-1 жеңілгені — ЖФ-2 жеңілгені',second:'Финал: ЖФ-1 жеңімпазы — ЖФ-2 жеңімпазы'},
];
function SpringLeagueInfo(){
 return <section id="league-format" className="spring-league" aria-labelledby="league-title">
  <div className="spring-league-heading"><div><span className="spring-kicker">БӘРІ ОСЫ ЖЕРДЕН БАСТАЛАДЫ</span><h2 id="league-title">Көктемгі лига · 2027</h2></div><span className="spring-league-dates"><CalendarDays size={18}/><time dateTime="2027-03-02">2 наурыз</time> — <time dateTime="2027-04-01">1 сәуір</time></span></div>
  <div className="spring-league-facts">
   <div><Users size={22}/><strong>8 команда</strong><span>Жоспарланған командалар саны</span></div>
   <div><Trophy size={22}/><strong>5×5 · газон</strong><span>4 алаң ойыншысы + 1 қақпашы</span></div>
   <div><Clock size={22}/><strong>2 × 7 минут</strong><span>Тайм арасындағы үзіліс — 1 минут</span></div>
   <div><CalendarDays size={22}/><strong>Сейсенбі · Бейсенбі</strong><span>Күніне 2 ойын: 16:30 және 16:50</span></div>
  </div>
  <div className="spring-league-bottom">
   <div className="spring-league-format"><h3>Жарыс қалай өтеді?</h3><ol><li><b>Топтық кезең.</b> Төрт командадан A және B топтары. Әр команда өз тобында 3 ойын өткізеді.</li><li><b>Жартылай финал — 30 наурыз.</b> Әр топтағы 1 және 2-орын өтеді: A1 — B2, B1 — A2.</li><li><b>Қорытынды — 1 сәуір.</b> 16:30-да III орын үшін ойын, 16:50-де финал. Барлығы 16 матч, 8 ойын күні.</li></ol></div>
   <div className="spring-league-referee"><ShieldCheck size={28}/><span>БАС ТӨРЕШІ</span><h3>Аманжол Д.</h3><p>7–10-сынып оқушылары жеке тіркеле алады. Команда құрамдары мен топтар тіркеу аяқталғаннан кейін бекітіледі.</p></div>
  </div>
  <details id="league-schedule" className="spring-league-schedule"><summary>Ойын күнтізбесі · 2 наурыз – 1 сәуір 2027</summary><div className="table-wrap"><table><caption>Сейсенбі және бейсенбі күндері бір алаңда екі ойыннан</caption><thead><tr><th scope="col">Күні · 2027</th><th scope="col">1-ойын · 16:30</th><th scope="col">2-ойын · 16:50</th></tr></thead><tbody>{springSchedule.map((match,index)=><tr key={match.date} className={index>=6?'spring-league-playoff':undefined}><th scope="row"><time dateTime={match.date}>{match.label}</time><small>{match.day}</small></th><td>{match.first}</td><td>{match.second}</td></tr>)}</tbody></table></div><p className="spring-league-key">A-1…A-4 және B-1…B-4 — жеребедегі орындар; нақты команда атаулары кейін енгізіледі. A1, A2, B1, B2 — топтық кезең қорытындысындағы орындар.</p></details>
  <p className="spring-league-break"><CalendarDays size={18}/><span><b>22–28 наурыз — каникул үзілісі.</b> Бұл күндері ойын өткізілмейді. Ауа райына байланысты кесте өзгерсе, осы бетте хабарланады.</span></p>
 </section>;
}
export default function SeasonPortal({canEdit=false}:{canEdit?:boolean}){
 const [season,setSeason]=useState('spring');
 const [summary,setSummary]=useState<Summary>({counts:[]});
 const [loaded,setLoaded]=useState(false),[loadError,setLoadError]=useState('');
 const [name,setName]=useState(''),[grade,setGrade]=useState(''),[classSuffix,setClassSuffix]=useState('');
 const [sending,setSending]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState(''),[filter,setFilter]=useState('all');
 useEffect(()=>{const sync=()=>setSeason(new URLSearchParams(location.search).get('season')==='autumn'?'autumn':'spring');sync();addEventListener('popstate',sync);return()=>removeEventListener('popstate',sync)},[]);
 const refresh=useCallback(async()=>{
  setLoadError('');
  try{const r=await fetch('/api/registrations',{cache:'no-store'});if(!r.ok)throw Error();const x=await r.json() as Summary;setSummary(x);setLoaded(true)}
  catch{setLoadError('Тіркелу қызметіне қосылу мүмкін болмады. Қайта жүктеп көріңіз.');setLoaded(false)}
 },[]);
 useEffect(()=>{const initial=setTimeout(()=>void refresh(),0);const timer=setInterval(()=>void refresh(),30000);return()=>{clearTimeout(initial);clearInterval(timer)}},[refresh]);
 function changeSeason(next:string){history.pushState(null,'','?season='+next);setSeason(next);window.scrollTo(0,0)}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setSending(true);setError('');
  const form=new FormData(e.currentTarget);
  try{
   const r=await fetch('/api/registrations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,grade:Number(grade),classSuffix,website:form.get('website')||''})});
   const x=await r.json() as {error?:string};if(!r.ok)throw Error(x.error||'Тіркелу сәтсіз аяқталды.');setSent(true);void refresh();
  }catch(e){setError(e instanceof Error?e.message:'Байланыс үзілді. Қайта жіберіп көріңіз.')}finally{setSending(false)}
 }
 function exportCSV(){
  const cell=(v:unknown)=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
  const rows=[['Аты-жөні','Сыныбы','Сынып әрпі','Тіркелген уақыты'],...(summary.registrations||[]).map(r=>[r.name,r.grade,r.classSuffix,r.createdAt])];
  const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Daryn-Cup-Koktem-2027.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const total=summary.counts.reduce((n,r)=>n+r.count,0);
 const registrations=(summary.registrations||[]).filter(r=>filter==='all'||r.grade===Number(filter));
 return <>
  <div className="season-switch" aria-label="Турнир маусымы">
   <a className="season-wordmark" href="/">DARYN <span>CUP</span></a>
   <div role="group" aria-label="Маусым таңдау">
    <button aria-pressed={season==='autumn'} onClick={()=>changeSeason('autumn')}>Күзгі маусым <small>2026 · аяқталды</small></button>
    <button aria-pressed={season==='spring'} onClick={()=>changeSeason('spring')}>Көктемгі лига <small>2027 · тіркелу</small></button>
   </div>
  </div>
  {season==='autumn'?<div className="autumn-season"><div className="autumn-notice">Күзгі маусым · 2026 — аяқталған турнирдің нәтижелері</div><Dashboard canEdit={canEdit}/></div>:<div className="spring-page">
   <div className="spring-intro"><span className="spring-kicker"><Leaf size={16}/> МЕКТЕП ФУТБОЛ ЛИГАСЫ</span><span className="spring-year">2027</span></div>
   <section className="spring-hero">
    <div className="spring-copy"><div className="spring-live"><i/> КЕЛЕСІ ЖЕҢІС ОСЫНДАН БАСТАЛАДЫ</div><h1>Көктемгі<br/><span>лига.</span></h1><p>2 наурыз – 1 сәуір 2027.<br/>Daryn Cup алаңында өз ойыныңды көрсет.</p><div className="spring-hero-actions"><a href="#registration" className="spring-cta">Маусымға тіркелу <Trophy size={20}/></a><a href="#spring-results" className="spring-league-link">Матчтар мен нәтижелер ↓</a><a href="#league-format" className="spring-league-link">Лига туралы ↓</a></div><div className="spring-grades">{grades.map(g=><span key={g}>{g}-сынып</span>)}</div></div>
    <div className="spring-cup" aria-hidden="true"><div className="spring-cup-ring"/><Trophy strokeWidth={1} size={170}/><b>DARYN CUP</b><span>БІР АЛАҢ. БІР МАҚСАТ.</span></div>
   </section>
   <div className="spring-strip"><span><Users size={20}/> 7–10-сынып оқушылары</span><span><CheckCircle2 size={20}/> Жеке тіркелуге болады</span><span><Trophy size={20}/> Көктемгі жаңа маусым</span></div>
   <SpringLeagueInfo/>
   <SpringResults canEdit={canEdit} participants={summary.registrations||[]}/>
   <div className="spring-grid">
    <section id="registration" className="spring-form-card">
     <span className="spring-kicker">АЛАҢҒА АЛҒАШҚЫ ҚАДАМ</span><h2>Қатысушыны тіркеу</h2><p>Өзің туралы мәліметті толтыр. Өтінім ұйымдастырушыға жіберіледі.</p>
     {sent?<div className="spring-success" role="status"><CheckCircle2 size={44}/><h3>Сәтті тіркелдіңіз!</h3><p>{name}, өтініміңіз сақталды. Лига кестесі осы беттегі «Ойын күнтізбесі» бөлімінде көрсетілген.</p><button onClick={()=>{setSent(false);setName('');setGrade('');setClassSuffix('')}}>Тағы бір оқушыны тіркеу</button></div>:<form onSubmit={submit}>
      <label htmlFor="spring-name">Оқушының аты-жөні<input id="spring-name" name="name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required minLength={3} maxLength={100} placeholder="Тегі мен аты"/></label>
      <div className="spring-form-row"><label htmlFor="spring-grade">Сыныбы<select id="spring-grade" name="grade" value={grade} onChange={e=>setGrade(e.target.value)} required><option value="" disabled>Сыныпты таңдаңыз</option>{grades.map(g=><option key={g} value={g}>{g}-сынып</option>)}</select></label><label htmlFor="spring-letter">Сынып әрпі <small>Міндетті емес</small><input id="spring-letter" name="classSuffix" value={classSuffix} onChange={e=>setClassSuffix(e.target.value)} maxLength={3} placeholder="А, Ә, Б…"/></label></div>
      <div className="spring-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <p className="spring-privacy">Тіркелгеннен кейін аты-жөніңіз бен сыныбыңыз төмендегі қатысушылар тізімінде бәріне көрінеді.</p>
      {error&&<p className="spring-error" role="alert">{error}</p>}
      <button type="submit" className="spring-cta" disabled={sending||!loaded}>{sending?'Жіберілуде…':'Тіркелу өтінімін жіберу'}<CheckCircle2 size={19}/></button>
     </form>}
     {loadError&&<div className="spring-error" role="alert">{loadError}<button onClick={refresh}><RefreshCw size={16}/> Қайта жүктеу</button></div>}
    </section>
    <div className="spring-side">
     <section className="spring-info-card"><span className="spring-kicker">ҚАТЫСУШЫЛАР</span><h2>{loaded?<><strong>{total}</strong> оқушы тіркелді</>:'Тіркелу мәліметтері'}</h2><div className="spring-counts">{grades.map(g=><div key={g}><span>{g}-сынып</span><b>{loaded?summary.counts.find(r=>r.grade===g)?.count||0:'—'}</b></div>)}</div><p><a href="#participants">Тіркелгендер тізімін көру →</a></p></section>
     <section className="spring-info-card"><Trophy className="spring-gold" size={30}/><h2>Лига туралы</h2><p>5×5 газон мини-футболы. 8 команда жоспарланған. Ойындар 2 наурыздан 1 сәуірге дейін, сейсенбі және бейсенбі күндері өтеді.</p><p>Командалар тіркеу аяқталған соң жасақталады. <a href="#league-format">Формат пен ойын күнтізбесін көру →</a></p></section>
     <button className="spring-archive" onClick={()=>changeSeason('autumn')}><span>КҮЗГІ МАУСЫМ · 2026<b>Өткен маусымның нәтижелері</b></span><Trophy size={24}/></button>
    </div>
   </div>
   <section id="participants" className="spring-admin spring-form-card" aria-labelledby="participants-title"><div className="spring-admin-head"><div><span className="spring-kicker">ҚАТЫСУШЫЛАР ТІЗІМІ</span><h2 id="participants-title">Тіркелген оқушылар</h2></div><div><button onClick={refresh}><RefreshCw size={17}/> Жаңарту</button>{canEdit&&<button onClick={exportCSV} disabled={!loaded}><Download size={17}/> Excel үшін CSV</button>}</div></div><p>Тізім 30 секунд сайын автоматты жаңарады.</p><label className="spring-filter">Сынып бойынша сүзу<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Барлық сынып</option>{grades.map(g=><option key={g} value={g}>{g}-сынып</option>)}</select></label><div className="table-wrap"><table><thead><tr><th>№</th><th>Аты-жөні</th><th>Сыныбы</th>{canEdit&&<th>Тіркелген күні</th>}</tr></thead><tbody>{registrations.map((r,index)=><tr key={`${r.grade}:${r.classSuffix}:${r.name}`}><td>{index+1}</td><td>{r.name}</td><td>{r.grade}{r.classSuffix}</td>{canEdit&&<td>{r.createdAt?new Date(r.createdAt).toLocaleDateString('kk-KZ',{timeZone:'Asia/Qyzylorda'}):'—'}</td>}</tr>)}</tbody></table></div>{!loaded&&!loadError&&<p role="status">Тізім жүктелуде…</p>}{loadError&&<p className="spring-error" role="alert">{loadError}</p>}{loaded&&!registrations.length&&<p>Әзірге осы сынып бойынша өтінім жоқ.</p>}</section>
   <div className="spring-footer"><b>DARYN <span>CUP</span></b><span>Бір алаң. Бір мақсат. Бір жеңіс.</span>{canEdit?<form action="/api/auth/logout" method="post"><button>Шығу</button></form>:<a href="/login">Ұйымдастырушының кіруі</a>}</div>
  </div>}
 </>;
}
