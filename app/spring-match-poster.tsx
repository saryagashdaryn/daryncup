'use client';

import {useState} from 'react';
import {SPRING_FIXTURES, springDone, springName, springParticipants, type SpringState} from '../lib/spring-league';

function loadCrest(path?: string) {
 return new Promise<HTMLImageElement | null>(resolve => {
  if (!path) { resolve(null); return; }
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = path;
 });
}

export default function MatchPoster({data, crestPath}: {
 data: SpringState;
 crestPath: (name: string) => string | undefined;
}) {
 const [selection, setSelection] = useState(SPRING_FIXTURES[0].id);
 const [format, setFormat] = useState('feed');
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');
 const match = SPRING_FIXTURES.find(fixture => fixture.id === selection)!;
 const pairs = springParticipants(data);
 const pair = pairs[match.id];
 const result = data.matches.find(item => item.id === match.id);
 const done = !!result && springDone(result);
 const names = [springName(data, pair.a, match.labelA), springName(data, pair.b, match.labelB)];
 const goals = [pair.a, pair.b].map(team => team ? data.players.filter(player => player.team === team && (result?.goals[player.id] || 0) > 0) : []);
 const months = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
 const [year, month, day] = match.date.split('-').map(Number);
 const date = day + ' ' + months[month - 1] + ' ' + year;
 const score = done ? result?.sa + ' : ' + result?.sb : 'VS';
 const penalties = done && result?.pa != null && result.pb != null ? 'ПЕНАЛЬТИ  ' + result.pa + ' : ' + result.pb : '';
 const missing = [result?.sa ?? 0, result?.sb ?? 0].map((total, i) => total - goals[i].reduce((sum, player) => sum + (result?.goals[player.id] ?? 0), 0));

 async function download() {
  setBusy(true);
  setError('');
  try {
   const logos = await Promise.all(names.map(name => loadCrest(crestPath(name))));
   if (logos.some((logo, i) => !logo && crestPath(names[i]))) throw new Error();
   const canvas = document.createElement('canvas');
   canvas.width = 1080;
   canvas.height = format === 'story' ? 1920 : 1350;
   const ctx = canvas.getContext('2d');
   if (!ctx) throw new Error();
   const offset = (canvas.height - 1350) / 2;
   const gradient = ctx.createLinearGradient(0, 0, 1080, canvas.height);
   gradient.addColorStop(0, '#102a35');
   gradient.addColorStop(0.48, '#132143');
   gradient.addColorStop(1, '#080f1b');
   ctx.fillStyle = gradient;
   ctx.fillRect(0, 0, 1080, canvas.height);
   ctx.strokeStyle = 'rgba(125,231,215,0.15)';
   ctx.lineWidth = 2;
   ctx.strokeRect(55, 95 + offset, 970, 1160);
   ctx.beginPath();
   ctx.arc(540, 481 + offset, 180, 0, Math.PI * 2);
   ctx.moveTo(540, 335 + offset);
   ctx.lineTo(540, 632 + offset);
   ctx.stroke();
   ctx.textAlign = 'center';
   const write = (value: string, x: number, y: number, size: number, width: number, color = '#ffffff') => {
    ctx.font = '700 ' + size + 'px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y + offset, width);
   };
   write('DARYN CUP', 540, 170, 82, 930);
   write('КӨКТЕМГІ ЛИГА 2027  /  МАТЧ №' + match.number, 540, 230, 32, 930, '#7de7d7');
   write(done ? 'МАТЧ НӘТИЖЕСІ' : 'ОЙЫН АФИШАСЫ', 540, 315, 37, 900);
   logos.forEach((logo, i) => {
    const x = i === 0 ? 275 : 805;
    if (logo) {
     const scale = Math.min(205 / logo.width, 205 / logo.height);
     const width = logo.width * scale;
     const height = logo.height * scale;
     ctx.fillStyle = '#ffffff';
     ctx.beginPath();
     ctx.roundRect(x - 111, 370 + offset, 222, 222, 28);
     ctx.fill();
     ctx.drawImage(logo, x - width / 2, 481 + offset - height / 2, width, height);
    }
    write(names[i], x, 655, 45, 440);
   });
   write(score, 540, 512, 76, 208, '#7de7d7');
   if (penalties) write(penalties, 540, 745, 29, 820);
   if (done) {
    write('ГОЛ АВТОРЛАРЫ', 540, 845, 30, 900);
    const lines = Math.max(1, ...goals.map((items, i) => items.length + Number(missing[i] > 0)));
    const step = Math.min(47, 270 / lines);
    goals.forEach((items, i) => {
     const x = i === 0 ? 275 : 805;
     const labels = items.map(player => player.name + ' · ' + result?.goals[player.id]);
     if (missing[i] > 0) labels.push('Авторы көрсетілмеген · ' + missing[i]);
     if (!labels.length) labels.push('Гол жоқ');
     labels.forEach((label, index) => write(label, x, 898 + index * step, Math.min(30, step * 0.84), 450));
    });
   }
   write(date + '  ·  ' + match.time, 540, 1215, 30, 940, '#a8bed9');
   const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
   if (!blob) throw new Error();
   const url = URL.createObjectURL(blob);
   const link = document.createElement('a');
   link.href = url;
   link.download = 'Daryn_Cup_2027_Match_' + match.number + '_' + format + '.png';
   link.click();
   setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
   setError('Суретті жасау мүмкін болмады. Қайта көріңіз.');
  } finally {
   setBusy(false);
  }
 }

 return <section aria-label="Instagram суреті">
  <div className="sr-section-heading"><h3>Instagram-ға матч суреті</h3></div>
  <div className="sr-section-heading" style={{flexWrap: 'wrap', gap: 16}}>
   <label className="sr-day-filter"><span>Матч</span><select value={selection} onChange={event => setSelection(event.target.value)}>
    {SPRING_FIXTURES.map(fixture => {
     const p = pairs[fixture.id];
     return <option key={fixture.id} value={fixture.id}>№{fixture.number} · {springName(data, p.a, fixture.labelA)} — {springName(data, p.b, fixture.labelB)}</option>;
    })}
   </select></label>
   <label className="sr-day-filter"><span>Формат</span><select value={format} onChange={event => setFormat(event.target.value)}>
    <option value="feed">Пост · 1080 × 1350</option><option value="story">Stories · 1080 × 1920</option>
   </select></label>
   <button className="sr-save" onClick={download} disabled={busy}>{busy ? 'Сурет дайындалуда…' : 'PNG жүктеу'}</button>
  </div>
  <article aria-label="Матч суретінің алдын ала көрінісі" style={{border: '1px solid #365469', borderRadius: 20, padding: 'clamp(14px, 4vw, 32px)', background: 'linear-gradient(145deg, #102a35, #132143 55%, #080f1b)', color: '#fff'}}>
   <div style={{textAlign: 'center', color: '#7de7d7', fontWeight: 800}}>DARYN CUP · МАТЧ №{match.number}</div>
   <p style={{textAlign: 'center', color: '#b4c8df'}}>{date} · {match.time}</p>
   <div style={{display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', alignItems: 'center', columnGap: 'clamp(8px, 3vw, 32px)', textAlign: 'center', padding: '20px 0'}}>
    {names.map((name, i) => <div key={i} style={{gridColumn: i === 0 ? 1 : 3, gridRow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', alignSelf: 'stretch', gap: 10, minWidth: 0}}>
     <div style={{width: 'clamp(46px, 10vw, 76px)', aspectRatio: '1', display: 'grid', placeItems: 'center', background: '#fff', borderRadius: 12, overflow: 'hidden'}}>
      {crestPath(name) ? <img src={crestPath(name)} alt="" style={{width: '88%', height: '88%', objectFit: 'contain'}}/> : <span style={{color: '#132143'}}>—</span>}
     </div>
     <strong style={{overflowWrap: 'anywhere'}}>{name}</strong>
    </div>)}
    <strong style={{gridColumn: 2, gridRow: 1, color: '#7de7d7', fontSize: 'clamp(24px, 6vw, 46px)', whiteSpace: 'nowrap'}}>{score}</strong>
   </div>
   {penalties && <p>{penalties}</p>}
   {done && <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16}}>
    {goals.map((players, i) => <div key={i}>
     <h4>{names[i]} · Гол авторлары</h4>
     {players.length > 0 && <ul>{players.map(player => <li key={player.id}>{player.name} · {result?.goals[player.id]}</li>)}</ul>}
     {missing[i] > 0 && <p>Авторы көрсетілмеген гол саны — {missing[i]}</p>}
     {!players.length && missing[i] === 0 && <p>Гол жоқ</p>}
    </div>)}
   </div>}
  </article>
  {error && <p role="alert">{error}</p>}
 </section>;
}
