// A handoff compares two self-contained records. One is reproduced from the
// saved file. The other starts at its last edition, as the desk does.
import {select,ensure,pick}from './series.js';
import {when,sign,place,unit,math,sourceText}from './copy.js';
import {esc}from './figure.js';
import {packet}from './packet.js';
import {inspect,describe,failed,overview,maxFiles}from './watch.js';

export const choices=['pending','follow','hold','clear'];
export function decision(id,l){
  ensure(choices.includes(id),'choice');
  const k=choices.indexOf(id);
  return pick(l,['Undecided','Edit copy','Check sources','Keep as is'],['Sin decidir','Editar texto','Revisar fuentes','Conservar'])[k];
}
export function proof(input,book){
  // Never use fields extracted from an unmatched document in a report.
  let x;
  try{x=inspect(input,book)}
  catch{return {check:failed(),choice:'pending'}}
  const comparison=ref=>select(book,ref.key,ref.first,ref.last);
  const old=comparison(x.saved);
  const after=x.since?comparison(x.since):null;
  const earlier=packet(old,x.language,x.legacy);
  const next=after?.ready?packet(after,x.language):null;
  return {check:x,choice:'pending',old,after,earlier,next};
}
export function choiceOK(row,id){
  if(!choices.includes(id))return false;
  if(['pending','hold'].includes(id))return true;
  if(!row.check.match)return false;
  return id==='follow'?!!row.next:!row.check.gaps;
}
export function decide(row,id){
  ensure(choiceOK(row,id),'choice');
  row.choice=id;
}
export function direction(row,l){
  const x=row.check,t=(en,es)=>pick(l,en,es);
  if(!x.match)return t('Could not reproduce','No se pudo reproducir');
  if(x.gaps)return t('Check the gaps','Revisa los huecos');
  if(x.reason==='same'&&x.changedLevels.length)return t('Revised levels','Valores revisados');
  const names={
    current:['Up to date','Al día'],
    same:['Same change','Misma variación'],
    missing:['Missing value','Falta un dato'],
    flip:['The sign reversed','Cambió el signo'],
    amount:['New amount','Cambió la cifra'],
    level:['Zero in one edition','Aparece un cero'],
    interim:['Check the middle','Mira las intermedias'],
    return:['Back to the first sign','Volvió al signo inicial']
  };
  return t(...names[x.reason]);
}
export function action(row,l){
  const x=row.check,t=(en,es)=>pick(l,en,es);
  if(!x.match)return describe(x,l).notes[0];
  const explain=[...describe(x,l).notes.slice(2)];
  if(!x.since)explain.unshift(t('No later edition in these data.','Estos datos no contienen una edición posterior.'));
  if(x.reason==='same'&&!x.changedLevels.length)explain.unshift(t('The reported change is the same. Check the two levels if you quoted either one.','La variación es la misma. Si citaste uno de los dos niveles, compruébalo.'));
  return [...new Set(explain)].filter(Boolean).join(' ');
}
export function calcs(row,l){
  if(!row.check.match)return '';
  const t=(en,es)=>pick(l,en,es);
  const rows=[...row.old.rows,...(row.after?row.after.rows.slice(1):[])];
  const field=val=>val===null?t('missing','sin datos'):sign(val,l);
  return '<ol class="maths">'+rows.map(r=>{
    const hint=r.year===row.old.last?t('Saved','Guardada'):r.year===row.after?.last?t('Latest','Última'):'';
    const label=[r.year,hint].filter(Boolean).join(' · ');
    const count=r.delta===null?field(r.after)+' − '+field(r.before)+' = '+field(null):math(r,l);
    const src=sourceText(row.old,r,l);
    return `<li><b>${esc(label)}</b><div><strong>${esc(count)}</strong><small>${esc(src)}</small></div></li>`;
  }).join('')+'</ol>';
}
export function head(row,l){
  if(!row.check.match)return direction(row,l);
  return place(row.old.series,l)+' · '+when(row.old,l);
}
export function summaryText(row,l){
  const x=row.check;
  if(!x.match)return action(row,l);
  const before=x.saved.last+' · '+sign(x.published,l),after=x.since?' → '+x.since.last+' · '+sign(x.latest,l):'';
  return before+after+' '+unit(row.old,l);
}
export function toSheet(items,l,sample){
  ensure(['en','es'].includes(l)&&typeof sample==='boolean'&&items.length&&items.length<=maxFiles,'report');
  const o=overview(items.map(x=>x.check));
  const t=(a,b)=>pick(l,a,b);
  const title=t('Copy desk handoff','Entrega de edición');
  const parts=items.map((row,i)=>{
    ensure(choiceOK(row,row.choice),'choice');
    const x=row.check;
    const field=(record,old)=>{
      const name=old?t('Saved','Guardada'):t('Possible revision','Revisión propuesta');
      const v=record.text;
      return `<section><h3>${name} · ${record.last} · ${record.language.toUpperCase()}</h3>
        <p lang="${record.language}">${esc(v.current)}</p>
        <h4>${t('Short alternative','Texto alternativo')}</h4><p lang="${record.language}">${esc(v.short)}</p>
        <h4>${t('Long description','Descripción larga')}</h4><p lang="${record.language}">${esc(v.description)}</p></section>`;
    };
    const copy=!x.match?'':field(row.earlier,true)+(row.next?field(row.next,false):
      x.since?`<p>${t('No proposed wording. Resolve the missing endpoint.','Sin texto propuesto. Falta un extremo de la comparación.')}</p>`:'')+
      `<h3>${t('Source rows','Filas de origen')}</h3>${calcs(row,l)}<p lang="${x.language}">${esc(row.earlier.text.caution)}</p>`;
    return `<article><h2>${i+1}. ${esc(head(row,l))}</h2><p><b>${t('Editorial decision','Decisión editorial')} · ${decision(row.choice,l)}</b></p>
      ${x.match?`<p>${esc(direction(row,l))} · ${esc(summaryText(row,l))}</p>`:''}
      <p>${esc(action(row,l))}</p>${copy}</article>`;
  }).join('');
  const summary=t('Files for review','Archivos para revisar')+' · '+o.review+' / '+o.count;
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
  <title>${title} · LedeTurn</title><style>
  body{max-width:48rem;color:#251f19;background:#fffdf7;font:100%/1.5 system-ui,sans-serif;margin:0 auto;padding:clamp(1rem,5vw,3rem);overflow-wrap:anywhere}
  h1,h2{font-family:Georgia,serif;line-height:1.16}h2{border-top:2px solid;padding-top:1rem}
  h3{color:#aa331c}h1,h2,h3,h4{margin:1.3rem 0 .35rem;break-after:avoid}p{margin:.3rem 0 .75rem;widows:3;orphans:3}
  .maths{list-style:none;padding:0}.maths li{border-top:1px solid #b3aea6;padding:.65em 0;break-inside:avoid}
  small{display:block}section{border-left:3px solid #ab321d;padding-left:1rem}
  section+section{border-left-color:#005f4a}section+section h3{color:#005f4a}
  @media print{
    @page{margin:13.5mm 14mm}
    body{background:white;max-width:none;padding:0;font-size:10.5pt;line-height:1.3;print-color-adjust:exact}
    header{margin-bottom:.75em}header strong{font-size:9pt;color:#53443b}
    h1{font-size:18pt;margin:3pt 0}h2{font-size:15pt;padding-top:6pt}
    p{margin:.23em 0 .36em}
    section{break-inside:avoid;padding-left:.8rem}
    article+article:has(section),article:has(section)+article:not(:has(section)){break-before:page}
    article:not(:has(section)){break-inside:avoid}
    article>h2{margin-top:.75em}article:first-child>h2{margin-top:.4em}
    h3{margin:.5em 0 .2em;font-size:12pt}
    h4{margin:.34em 0 .1em}
    .maths{margin:.4em 0}
    .maths li{display:grid;grid-template-columns:21% 1fr;padding:.35em 0;column-gap:1.2%}
    small{font-size:9pt}
  }
  </style></head><body><header><strong>LedeTurn · Edition Watch</strong>
  <h1>${title}</h1><p>${sample?t('Practice records. ','Fichas de práctica. '):''}${summary} · ${t('Unverified','Sin verificar')} · ${o.unverified}.</p>
  <p>${t('Input order is preserved. Match refers to these rows and this renderer. Any revision needs an editor. Nothing has been published.','Se conserva el orden de entrada. Cada cotejo depende de estas filas y de esta versión de LedeTurn. Toda revisión requiere un editor. Nada se ha publicado.')}</p>
  </header><main>${parts}</main></body></html>\n`;
}

// Mark only changed words, editions and whole signed numbers. Never split
// a decimal or thousands separator. Preserve every original space.
export function beforeAfter(a,b){
  if(!a||!b||a===b)return [esc(a||''),esc(b||'')];
  const tokens=s=>Array.from(s.matchAll(/[+\-−]?\d+(?:[.,]\d+)*|[\p{L}\p{M}]+|[^\s]/gu));
  const x=tokens(a),y=tokens(b);
  // All templates are bounded. If a future template exceeds this bound,
  // omit emphasis instead of attempting an unbounded comparison.
  if(x.length>768||y.length>768)return [esc(a),esc(b)];
  const grid=Array.from({length:x.length+1},()=>new Uint16Array(y.length+1));
  for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--){
    grid[i][j]=x[i][0]===y[j][0]?grid[i+1][j+1]+1:Math.max(grid[i+1][j],grid[i][j+1]);
  }
  const u=new Set(),v=new Set();
  let i=0,j=0;
  while(i<x.length&&j<y.length){
    if(x[i][0]===y[j][0]){u.add(i++);v.add(j++)}
    else if(grid[i+1][j]>=grid[i][j+1])i++;
    else j++;
  }
  const render=(s,words,kept)=>{
    let out='',offset=0,active=false;
    for(const [i,word]of words.entries()){
      if(active&&kept.has(i)){out+='</mark>';active=false}
      out+=esc(s.slice(offset,word.index));
      if(!active&&!kept.has(i)){out+='<mark>';active=true}
      out+=esc(word[0]);offset=word.index+word[0].length;
    }
    return out+(active?'</mark>':'')+esc(s.slice(offset));
  };
  return [render(a,x,u),render(b,y,v)];
}
