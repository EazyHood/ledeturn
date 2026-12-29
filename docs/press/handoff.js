// The private report deliberately excludes original excerpts, returned drafts,
// provider details and file names. Text kept by the editor is approved copy.
import {pick,ensure}from './series.js';
import {sign,place,when,unit,sourceText,math}from './copy.js';
import {esc,credit}from './figure.js';
import {fields,comparePair,invalidCopy,compareText}from './paste.js';

export function label(key,l){
  return key==='caption'?pick(l,'Caption','Pie del gráfico'):pick(l,'Alt text','Texto alternativo');
}
export function pairTitle(pair,l){
  const titles={
    opposite:['One says up, the other down','Un texto indica un alza y el otro una caída'],
    different:['The amounts differ','Las cifras son distintas'],
    agree:['Both give the same change','Ambos dan la misma variación'],
    review:['Check the wording','Revisa las palabras']
  };
  return pick(l,...titles[pair]);
}
export function reason(read,l){
  const status={
    empty:['No text supplied','Campo vacío'],
    review:['Check by hand','Revisión manual'],
    dated:['Names an earlier edition','Cita una edición anterior'],
    opposite:['Opposite direction','Sentido opuesto'],
    zero:['Only one figure is zero','Solo uno da cero'],
    different:['Different amount','Otra cifra'],
    match:['Same change as the target','Coincide la variación']
  };
  return pick(l,...status[read.kind]);
}
export function agreement(read,l){
  if(read.kind==='empty')return pick(l,'Nothing to compare.','No hay nada que cotejar.');
  if(read.value===null)return pick(l,'No single supported count. Read the original in context.',
    'No se reconoce una sola cifra válida. Lee el original en contexto.');
  if(read.edition)return pick(l,`Exact template for ${read.edition} after spacing normalization.`,
    `Plantilla de ${read.edition} tras normalizar espacios.`);
  if(!read.years.length)return pick(l,'No available change in the selected editions matches this amount.','Ninguna variación calculable en las ediciones elegidas coincide con esta cifra.');
  return pick(l,'Same amount in ','Misma cifra en ')+read.years.join(', ')+'.';
}
export function approve(c,l,original,keep,confirmed){
  ensure(confirmed===true,'approval');
  const review=comparePair(c,original,l);
  const approved={};
  for(const key of fields){
    ensure(keep[key]===true||keep[key]===false,'choice');
    ensure(!keep[key]||review.parts[key].kind==='match','keep');
    approved[key]=keep[key]?original[key]:review.proposal[key];
    ensure(!invalidCopy(approved[key]),'invalid');
  }
  return approved;
}
export function compareReturn(approved,returned){
  return Object.fromEntries(fields.map(k=>[k,compareText(approved[k],returned[k])]));
}
export function report(c,l,{original,keep,checked,back,demo=false}){
  const t=(en,es)=>pick(l,en,es),approved=approve(c,l,original,keep,checked);
  const pair=comparePair(c,original,l),returned=compareReturn(approved,back);
  ensure(fields.every(key=>returned[key].same),'return');
  const title=t('Caption and alt text','Pie y texto alternativo');
  const subject=place(c.series,l);
  const blocks=fields.map(key=>{
    const was=pair.parts[key],old=was.value===null?'':sign(was.value,l)+' · ';
    return `<section><h2>${label(key,l)}</h2>
    <p class="source">${t('First reading','Primera lectura')} · ${old}${reason(was,l)}. ${agreement(was,l)}</p>
    <p class="decision">${keep[key]?t('Kept by editor','Conservado por el editor'):t('Replacement approved','Sustitución aprobada')}</p>
    <p class="copy">${esc(approved[key])}</p></section>`;
  }).join('');
  return `<!doctype html>
<html lang="${l}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(subject)} · ${title} · LedeTurn</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:clamp(1rem,5vw,3rem);max-width:51rem;color:#261e17;background:#fcf9f2;font:1rem/1.56 system-ui,sans-serif;overflow-wrap:anywhere}
h1,h2,h3,p{margin:0 0 .6rem}h1{font:600 clamp(2rem,5vw,3.4rem)/1.05 Georgia,serif;letter-spacing:-.035em}h2,h3{font-size:1.14rem}section,header,footer{padding:1.15rem 0;border-top:1px solid}
header{border-top:4px solid}.decision{color:#07513c;font-weight:660;margin-top:.95rem}.copy{font:1.32rem/1.35 Georgia,serif;white-space:pre-wrap}
.copy::before{content:"";display:block}.source,footer{font-size:.92rem;color:#50483b}header strong{color:#07513c}ul{padding-left:1.2rem}li{margin-bottom:.7rem}li span{display:block}span,p{font-variant-numeric:tabular-nums}
@media print{@page{margin:16mm}body{background:white;font-size:10pt;padding:0}h1{font-size:20pt}.copy{font-size:12pt}.source,footer{font-size:9pt}section,header,footer{padding:9pt 0}li,.decision,h2,section{break-inside:avoid}h2,.decision{break-after:avoid}}
</style></head>
<body><main><header><p>LedeTurn · ${title}</p>
${demo?'<p><strong>'+t('Practice copy · Sample texts','Ejercicio con textos de práctica')+'</strong></p>':''}
<h1>${esc(subject)}</h1>
<p>${esc(when(c,l))} · ${esc(unit(c,l))}</p>
<p>${t('Target edition','Edición elegida')} ${c.last} · <strong>${sign(c.now.delta,l)}</strong></p>
<p>${t('Both pasted fields matched the approved text.','Los dos campos vueltos a pegar coinciden con la copia aprobada.')}</p>
</header>${blocks}
<footer><h2>${t('Source check','Comprobación de la fuente')}</h2>
<p>${esc(credit(c,l))}</p>
<ul>${c.rows.map(r=>`<li>${r.year} · <b>${math(r,l)}</b><span>${esc(sourceText(c,r,l))}</span></li>`).join('')}</ul>
${c.incomplete?`<p>${t('Some intermediate data are missing.','Faltan datos intermedios.')}</p>`:''}
<p>${t('The first reading compares counts within a single period. Equal amounts do not identify a source. The editor ticked the context check. The final check compares pasted characters, with line endings normalized. It cannot inspect a live page, the image or what assistive technology announces.','La primera lectura compara cifras en un período. La misma cantidad puede aparecer en varias fuentes. El editor marcó la casilla de revisión del contexto. El cotejo final compara los caracteres pegados tras normalizar los saltos de línea. No revisa la página publicada, la imagen ni lo que anuncia un lector de pantalla.')}</p>
<p>${t('This file includes the approved text and figures. Share it only with the intended reader.','Este archivo contiene los textos y cifras aprobados. Compártelo solo con el destinatario previsto.')}</p>
</footer></main></body></html>`;
}
