'use client';
import {useState} from 'react';
import {type Data,type Auction,auctionState,leagueGoals,startingPrice,leagueTable,AUCTION_BUDGET} from '../lib/tournament';
const money=(n:number)=>new Intl.NumberFormat('kk-KZ').format(n)+' ₸';
export default function TransferAuction({data}:{data:Data,canEdit?:boolean,onChange?:(a:Auction)=>void}){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('');
 const a=auctionState(data),table=leagueTable(data);
 const lots=a.transfers.flatMap(transfer=>{const player=data.players.find(p=>p.id===transfer.player);return player?[{player,transfer}]:[]});
 const visible=lots.filter(({player,transfer})=>(!filter||transfer.from===filter)&&player.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
 const team=(id:string)=>data.teams.find(t=>t.id===id);
 return <section className="panel auction-panel" id="auction">
  <div className="panel-head"><h2>🔨 Трансфер аукционы</h2><span className="pill">АУКЦИОН ҚОРЫТЫНДЫСЫ</span></div>
  <div className="playoff-notice">Аукционда сатылған ойыншылар ғана көрсетілген. Сатып алған командалар мен трансфер бағалары сақталған.<br/>Барлық баға — виртуалды теңге. Нақты ақша қолданылмайды.</div>
  <div className="budget-grid">{table.slice(0,4).map(t=>{const bought=a.transfers.filter(v=>v.to===t.id),spent=bought.reduce((sum,v)=>sum+v.price,0);return <div key={t.id}><h3>{t.name}</h3><b>{money(AUCTION_BUDGET-spent)}</b><small>Қалған бюджет</small><p>Жұмсалды: {money(spent)}<br/>Қосылды: {bought.length}/3</p></div>})}</div>
  <div className="auction-filters"><label>Ойыншыны іздеу<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Аты-жөні"/></label><label>Бұрынғы команда<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Барлық командалар</option>{data.teams.filter(t=>lots.some(l=>l.transfer.from===t.id)).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>
  <div className="auction-grid">{visible.map(({player,transfer})=><article className="auction-lot sold" key={player.id}>
   <div className="lot-heading">{team(transfer.from)?.logo&&<img src={team(transfer.from)?.logo} alt=""/>}<div><h3>{player.name}</h3><small>{team(transfer.from)?.name}</small></div><span className="lot-goals">⚽ {leagueGoals(data,player.id)}</span></div>
   <div className="lot-label">САТЫЛДЫ</div><div className="lot-price"><span>Бастапқы баға</span><b>{money(a.basePrices[player.id]??startingPrice(leagueGoals(data,player.id)))}</b></div>
   <div className="transfer-result"><b>✓ {team(transfer.to)?.name}</b><p>{money(transfer.price)} · келісімі расталған</p></div>
  </article>)}</div>
  {!visible.length&&<p className="empty">{lots.length?'Іздеу бойынша ойыншы табылмады.':'Әзірге бекітілген трансфер жоқ.'}</p>}
  <div className="panel-head"><h2>Трансфер тарихы</h2><span>{a.transfers.length} ойыншы</span></div>
  {a.transfers.map(t=><div className="transfer-history" key={t.player}><b>{data.players.find(p=>p.id===t.player)?.name}</b><span>{team(t.from)?.name} → {team(t.to)?.name}</span><strong>{money(t.price)}</strong></div>)}
  {!a.transfers.length&&<p className="empty">Әзірге бекітілген трансфер жоқ.</p>}
  <p className="hint">Топтық кезеңдегі матчтар мен голдар өзгермейді. Жаңа команда құрамы тек плей-оффта қолданылады.</p>
 </section>;
}
