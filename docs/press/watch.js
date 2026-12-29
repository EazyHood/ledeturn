// Compare the *last published* change in a reproduced file with newer
// editions of exactly the same observations. A read never executes HTML.
import {select,ensure,ref,pick}from './series.js';
import {place,unit,when,sign,tag}from './copy.js';
import {reopen,jsonText}from './packet.js';
export const maxFiles=50;
export function inspect(text,book){
  const {casefile:saved,language,latest,legacy}=reopen(text,book);
  const newer=latest?select(book,saved.series.key,saved.last,latest):null;
  const focus=newer||saved;
  const {name,unit:u,start,end,code}=saved.series;
  const reason=newer?newer.status:'current';
  const gaps=saved.incomplete||!!newer?.incomplete;
  // Even an unchanged difference can conceal two revised levels in the
  // saved table. Retain which later editions differ from the saved row.
  const changedLevels=(newer?.rows.slice(1)||[]).filter(r=>r.delta!==null&&
    (r.before!==saved.now.before||r.after!==saved.now.after)).map(r=>r.year);
  const review=gaps||changedLevels.length>0||!['same','current'].includes(reason);
  return {
    match:true,reason,review,gaps,changedLevels,language,...(legacy?{legacy:true}:{}),series:{name,unit:u,start,end,code},
    saved:ref(saved),since:newer?ref(newer):null,
    published:saved.now.delta,latest:focus.now.delta,
    revision:newer?newer.adjustment:null,reversals:newer?.turns||[],
    missing:[...saved.missing,...(newer?.missing||[])],
    skipped:[...saved.skipped,...(newer?.skipped||[])]
  };
}
export function failed(){
  // Keep no content from an unverified file.
  return {match:false,review:true,reason:'unverified'};
}
export function overview(items){
  ensure(items.length>0&&items.length<=maxFiles,'count');
  const matches=items.filter(x=>x.match);
  return {
    count:items.length,unverified:items.length-matches.length,
    newer:matches.filter(x=>x.since).length,
    changed:matches.filter(x=>x.since&&x.latest!==null&&x.revision!==0).length,
    reversals:matches.filter(x=>x.reversals.length).length,
    gaps:matches.filter(x=>x.gaps).length,
    review:items.filter(x=>x.review).length
  };
}
export function describe(x,l){
  const t=(a,b)=>pick(l,a,b);
  if(!x.match)return {
    name:t('Unverified file','Archivo sin verificar'),
    notes:[t('Use the original HTML or JSON, renderer and source rows.','Usa el HTML o JSON original, la misma versión de LedeTurn y las filas de origen.')]
  };
  const c={series:x.series,status:x.reason,old:{delta:x.published},origin:x.series.code?'census':'desk'};
  const name=place(x.series,l)+' · '+when(c,l);
  const old=x.saved.last+' · '+sign(x.published,l);
  const next=x.since?' → '+x.since.last+' · '+sign(x.latest,l):'';
  const notes=[(x.since?tag(c,l):t('No later edition','Sin edición posterior')),
    old+next+' '+unit(c,l)];
  const action={
    flip:t('Check the verb and the amount.','Revisa el verbo y la cifra.'),
    amount:t('Check the amount. The direction is unchanged.','Revisa la cifra. El sentido se mantiene.'),
    return:t('Read the intervening editions before describing a trend.','Lee las ediciones intermedias antes de describir una tendencia.'),
    interim:t('The end values hide an interim revision.','Los extremos ocultan una revisión intermedia.'),
    level:t('Review the wording for a transition to or from zero.','Revisa la redacción del cambio desde o hacia cero.'),
    missing:t('Check the source before drafting.','Comprueba la fuente antes de redactar.')
  }[x.reason];
  if(action)notes.push(action);
  if(x.reason==='same'&&x.changedLevels?.length)notes.push(
    t('The net change is the same. Check the revised levels in the table.','La variación se mantiene, pero cambiaron los valores. Revisa la tabla.')+' · '+x.changedLevels.join(', '));
  if(x.reversals.length)notes.push(t('The sign reversed in ','El signo cambió en ')+x.reversals.join(', ')+'.');
  if(x.missing.length)notes.push(t('Missing values','Faltan datos')+' · '+x.missing.join(', '));
  if(x.skipped.length)notes.push(t('Gaps between editions','Huecos entre ediciones')+' · '+x.skipped.map(a=>a.join('–')).join(', '));
  return {name,notes};
}
// Examples are generated from the shipped Census snapshots. These are
// illustrative files, not evidence that a newsroom published those figures.
export function samples(book,l){
  ensure(book.origin==='census','source');
  return [['15-2023',2023,2024],['15-2023',2023,2025],['02-2022',2022,2023],['15-2023',2023,2026]]
    .map(([key,a,b])=>jsonText(select(book,key,a,b),l));
}
