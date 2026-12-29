// Re-open a figure against the selected source without executing or parsing
// its markup. Byte-for-byte reproduction tests consistency, not authorship.
import {ensure,select,ref,sameWindow,pick,lang}from './series.js';
import {maxBytes}from './import.js';
import {place,when,unit,alt,caption,note,reading,limit,sourceText,tag,math}from './copy.js';
import {bars,table,sources,credit,esc,figureStyles}from './figure.js';
export const format='ledeturn/figure/1';
const marker='<template id="ledeturn-record">';
const ending='</template>';
const title=(c,l)=>place(c.series,l)+' · '+when(c,l);
function canonical(data){
  return JSON.stringify(data,null,2).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')+'\n';
}
export function packet(c,l,legacy=false){
  ensure(c.ready,'missing');
  ensure(lang(l)===l,'language');
  const {code,name,unit:u,start,end}=c.series;
  const details=c.rows.map(r=>({...r,calculation:math(r,l),source:sourceText(c,r,l)}));
  return {format,language:l,origin:c.origin,window:{code,name,unit:u,start,end},first:c.first,last:c.last,
    rows:details,releases:c.releases.map(r=>({year:r.year,name:r.name,url:r.url,bytes:r.bytes,sha256:r.sha256})),
    revision:{status:c.status,adjustment:c.adjustment,signReversals:c.turns,changes:c.shifts,missing:c.missing,skipped:c.skipped},
    text:{earlier:caption(c,c.old,l),current:caption(c,c.now,l),short:alt(c,l),description:reading(c,l,legacy),
      note:note(c,l,legacy),caution:limit(c,l),credit:credit(c,l)}};
}
export const jsonText=(c,l)=>canonical(packet(c,l));
// The reader copy is independent of the editor. There are no imports,
// remote fonts, scripts, cookies, timers or downloaded runtime dependencies.
const sheet=`
*{box-sizing:border-box}html{color-scheme:light dark;font:100%/1.55 system-ui,sans-serif;--paper:#fffdf6;--ink:#1e211e;--rule:#cbc9bb;--muted:#565b53;--wash:#ebeae2;--red:#ab321d;--teal:#086450;background:var(--paper);color:var(--ink)}
body{max-width:47rem;margin:auto;padding:clamp(1.1rem,5vw,3rem);overflow-wrap:anywhere}
header,footer{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;border-bottom:2px solid;font-size:.85rem;flex-wrap:wrap}
header strong{font:bold italic 1.7rem Georgia,serif;letter-spacing:-.05em}
h1{font:normal clamp(1.85rem,4.8vw,2.8rem)/1.1 Georgia,serif;margin:.85em 0 .58em;letter-spacing:-.025em;text-wrap:balance}
h2{font-size:1.2rem;line-height:1.2;margin:1.5rem 0 .5rem}
p{margin:.6em 0 .8em}figure{margin:0}figcaption{font-weight:620;font-size:1.12rem;margin-bottom:.75rem}
section,.values{padding:.6rem 0;margin:1rem 0}
figure,section,.values{break-inside:avoid}footer{border-top:1px solid;border-bottom:0;margin-top:1.5rem}
@media(prefers-color-scheme:dark){html{--paper:#161c19;--ink:#f5f0de;--muted:#c2c4b8;--rule:#4d5852;--wash:#27332e;--red:#ff9b85;--teal:#78dcbc}}
${figureStyles}
@media print{html{background:white;--ink:#161815;--muted:#28302a;--red:#96230c;--teal:#095544;--rule:#c6c6c6;--wash:#efefef;font-size:10.3pt;print-color-adjust:exact}body{max-width:none;padding:0;--row:2.6rem}.sources li{padding:.45rem 0}h2{break-after:avoid}.sources{break-inside:auto}@page{margin:16mm}}
`;
export function article(c,l,legacy=false){
  const p=packet(c,l,legacy),t=p.text,en=l==='en';
  const titleText=title(c,l);
  const more=pick(l,'How to read this figure','Cómo leer el gráfico');
  const watch=pick(l,'Revision note','Nota de revisión');
  const stats=pick(l,'Check the arithmetic','Comprueba las cifras');
  const langLabel=pick(l,'Chart with data','Gráfico con datos');
  return `<!doctype html>
<html lang="${l}"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titleText)} · LedeTurn</title><style>${sheet}</style></head>
<body><header><strong>LedeTurn</strong><span>${langLabel} · ${c.first} → ${c.last}</span></header>
<main><h1>${esc(titleText)}</h1>
<figure><figcaption>${esc(t.current)}</figcaption>${bars(c,l)}</figure>
<section><h2>${more}</h2><p>${esc(t.description)}</p><p>${esc(t.caution)}</p></section>
${table(c,l)}
<section><h2>${watch}</h2><p>${esc(t.note)}</p></section>
<h2>${stats}</h2><p>${esc(t.credit)}</p>${sources(c,l)}
</main><footer><p>${en?'To recheck this figure, open this file in LedeTurn with the same data.':'Para volver a comprobar el gráfico, abre este archivo en LedeTurn con los mismos datos.'}</p></footer>
${marker}${canonical(p)}${ending}</body></html>
`;
}
export function reopen(file,book){
  ensure(typeof file==='string'&&file.length<=maxBytes&&new TextEncoder().encode(file).length<=maxBytes,'size');
  const text=file.replace(/^\uFEFF/,'').replaceAll('\r\n','\n');
  const page=text.startsWith('<!doctype html>\n');
  const begin=text.indexOf(marker),end=text.indexOf(ending);
  ensure(!page||begin>0&&end>begin,'packet');
  let data;
  try{data=JSON.parse(page?text.slice(begin+marker.length,end):text)}
  catch{throw new Error('packet')}
  ensure(data?.format===format&&data.language===lang(data.language)&&data.window,'packet');
  ensure(book?.origin===data.origin,'origin');
  const s=book.series.find(s=>s.code===data.window.code&&sameWindow(s,data.window));
  ensure(s,'window');
  const c=select(book,s.key,data.first,data.last);
  const l=data.language;
  const restored=page?article(c,l):jsonText(c,l);
  // The earlier release used different wording for two endpoints with
  // intermediate years. Match one complete rendering. Never relax the
  // comparison of fields, accept a hybrid or execute the supplied HTML.
  const legacy=restored!==text&&c.rows.length>2&&
    (page?article(c,l,true):canonical(packet(c,l,true)))===text;
  ensure(restored===text||legacy,'different');
  const latest=s.rows.at(-1).year;
  return {casefile:c,language:l,...(legacy?{legacy:true}:{}),latest:latest>c.last?latest:null,reference:ref(c)};
}
export function filename(c,l){
  return ['ledeturn',c.series.code??c.series.key,c.series.end,c.first,c.last,lang(l)].join('-');
}
