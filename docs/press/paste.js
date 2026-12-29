// A narrowly scoped copy desk. This module takes strings and a selected
// series. It neither loads documents nor has a model, network or DOM dependency.
import {ensure,pick} from './series.js';
import {caption,place,when,span,times,num,unit,sign} from './copy.js';

export const maxCopy=1600;
export const fields=['caption','alt'];
const spaces=/[\t\n\r \u00a0\u202f]+/gu;
const control=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufffd]/u;
const uncertain=/(?:^|[^\p{L}])(?:not|no|never|neither|didn['’]t|hasn['’]t|wasn['’]t|isn['’]t|won['’]t|without|would|should|could|will|might|may|can|nearly|roughly|around|about|approximately|estimated at|at least|at most|almost|over|more than|less than|forecast|predicted|expected|projected|per cent|percent|percentage|thousand|million|billion|nunca|ni|sin|sino|aproximadamente|alrededor|casi|cerca|menos de|mas de|al menos|podria|habria|espera|proyecta|aumentara|bajara|miles?|mil|millones?|por ciento)(?!\p{L})/u;
const barred=/[\p{Sc}%‰#?¿<>=~≈±\/\\]/u;
const units='residents?|people|persons?|inhabitants?|habitantes?|residentes?|personas?';
const phrases=[
  ['up','(?:rose|grew|increased|climbed|gained|up)(?: by)?|(?:increase|gain|rise) of|(?:subida|incremento|aumento|ganancia|alza) de|(?:gano|subio|sumo|crecio|aumento|incremento)(?: en)?'],
  ['down','(?:fell|dropped|shr[au]nk|declined|decreased|lost|down)(?: by)?|(?:decrease|drop|loss|fall|decline) of|(?:perdida|baja|disminucion|descenso|caida|reduccion) de|(?:perdio|bajo|disminuyo|cayo|descendio|resto|se redujo)(?: en)?'],
  ['delta','(?:net )?change(?: of)?|(?:variacion|cambio)(?: net[ao])?(?: de)?'],
  ['zero','held steady|unchanged|no change|stayed flat|se mantuvo estable|sin cambios?|no cambio']
];
const rules=phrases.map(([kind,v])=>[kind,
  new RegExp('(?<![\\p{L}\\p{N}_])(?:'+v+')(?![\\p{L}\\p{N}_])','gu')]);
const countUnit=new RegExp('^ (?:'+units+')(?![\\p{L}\\p{N}_])','u');
const fold=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const clean=t=>t.normalize('NFC').replace(spaces,' ').trim();

export function invalidCopy(value){
  if(typeof value!=='string')return 'content';
  if(value.length>maxCopy)return 'length';
  if(control.test(value)||/[\ud800-\udfff]/u.test(value))return 'content';
  return '';
}
function amount(s,l){
  const sep=l==='es'?'\\.':',';
  if(!new RegExp('^(?:0|[1-9][0-9]{0,12}|[1-9][0-9]{0,2}(?:'+sep+'[0-9]{3}){1,4})$').test(s))return null;
  const n=Number(s.replace(/[,.]/g,''));
  return Number.isSafeInteger(n)&&n<=1999999999998?n:null;
}
function result(kind,extra={}){return {kind,value:null,quote:'',...extra}}
const quote=(raw,start,stop,value)=>result('read',{value,start,stop,quote:raw.slice(start,stop)});

// All offsets are in the returned, whitespace-normalized text. Restrict
// automatic readings to simple counts. A leading direction supplies the sign.
// Only explicit +/− may supply it after "net change" or in a bare number.
// A count alone cannot establish the subject or period. A recognized clause
// must also have a familiar frame. Unknown wording stays with the editor.
const trimFrame=s=>s.replace(/^[ .,:;!·"'“”‘’()]+|[ .,:;!·"'“”‘’()]+$/gu,'');
function supportedFrame(before,after,c,l){
  const start=c.series.start.slice(0,4),end=c.series.end.slice(0,4);
  const dates=[when(c,l),span(c,l)];
  if(c.origin==='census'){
    const [x,y]=times(c,l);
    dates.push(start+'–'+end,start+'-'+end,'from '+x+' to '+y,'del '+x+' al '+y,
      'from '+start+' to '+end,'between '+start+' and '+end,
      'entre '+start+' y '+end,'de '+start+' a '+end);
  }
  const frames=dates.flatMap(value=>['','in ','en ','during ','durante '].map(prefix=>fold(prefix+value)))
    .sort((a,b)=>b.length-a.length);
  let literal=before.trim();
  let lead=fold(trimFrame(literal)),tail=fold(trimFrame(after));
  if(tail){
    if(!frames.includes(tail))return false;
  }else{
    const whenFirst=frames.find(x=>lead===x||lead.startsWith(x)&&/^[ .,:;·]/.test(lead.slice(x.length)));
    if(whenFirst){
      literal=literal.slice(whenFirst.length)
        .replace(/^[ .,:;·]+/u,'');
      lead=trimFrame(lead.slice(whenFirst.length));
    }
  }
  const labels=new Set(['','a','an','un','una']);
  // An editor's labels can differ only by case or accent. Never fold them.
  if(c.origin!=='census'){
    if(!literal)return true;
    return literal===c.series.name||literal===c.series.name+',';
  }
  const names=[fold(c.series.name),fold(place(c.series,l))];
  if(c.origin==='census'){
    if(c.series.code==='15')names.push('hawaiʻi','hawai’i','hawai');
    labels.add('its population');
    const subjects=['population','the population','the population estimate','the estimated population',
      'the estimate','the state','el estado','la poblacion','la estimacion','la poblacion estimada'];
    for(const x of subjects)labels.add(x);
    for(const n of names){
      for(const pattern of [
        n+' population',n+"'s population",n+'’s population','population in '+n,'the population in '+n,
        'the population of '+n,'the estimated population of '+n,'the population estimate for '+n,
        'la poblacion de '+n,'la poblacion en '+n,'la poblacion estimada de '+n,'el estado de '+n,
        n+' had a',n+' recorded a',n+' registro una',n+' registro un','hubo una','hubo un'
      ])labels.add(pattern);
    }
  }
  for(const n of names)labels.add(trimFrame(n));
  return labels.has(lead);
}
// "May" can be a month in a supported date. A private unit named
// "miles" is handled as a literal unit before considering uncertainty.
const unsure=s=>uncertain.test(s.replace(/\bmay(?= [0-9]{1,2}, [0-9]{4}\b)/gu,' '));
function readSimple(text,l,c){
  if(!text)return result('empty');
  const s=fold(text);
  if(s.length!==text.length||barred.test(s)||/[\p{Number}]/u.test(s.replace(/[0-9]/g,'')))return result('review');
  const hits=[];
  for(const [kind,rx]of rules)for(const m of s.matchAll(rx))hits.push({kind,at:m.index,end:m.index+m[0].length});
  const simple=hits.filter(m=>m.kind!=='delta'||!hits.some(z=>z.kind==='zero'&&m.at>z.at&&m.end<=z.end));
  if(simple.length>1)return result('review');
  const hit=simple[0];
  if(hit?.kind==='zero'){
    const other=s.slice(0,hit.at)+' '+s.slice(hit.end);
    if(unsure(other)||!supportedFrame(text.slice(0,hit.at),text.slice(hit.end),c,l))return result('review');
    return quote(text,hit.at,hit.end,0);
  }
  const start=hit?.end??0;
  const front=s.slice(start);
  const lead=hit?/^(?: |: |:)/u.exec(front)?.[0]:'';
  if(lead===undefined)return result('review');
  const token=/^([+−-]?)([0-9]+(?:[,.][0-9]+)*)/u.exec(front.slice(lead.length));
  if(!token)return result('review');
  const n=amount(token[2],l);
  if(n===null)return result('review');
  let value;
  if(!hit||hit.kind==='delta'){
    if(!token[1]&&n!==0)return result('review');
    value=(token[1]==='-'||token[1]==='−')?-n:n;
  }else{
    if(token[1]||n===0)return result('review');
    value=hit.kind==='up'?n:-n;
  }
  const finish=start+lead.length+token[0].length;
  const rest=s.slice(finish);
  const custom=' '+c.series.unit;
  const tail=c.origin==='census'?(rest.match(countUnit)?.[0]||''):
    text.startsWith(custom,finish)&&!/[\p{L}\p{N}_]/u.test(rest.slice(custom.length,custom.length+1))?custom:'';
  if(unsure(s.slice(0,finish)+' '+rest.slice(tail.length)))return result('review');
  if(!tail&&!token[1]&&n>=1800&&n<=2199)return result('review');
  if(!supportedFrame(text.slice(0,hit?.at??0),text.slice(finish+tail.length),c,l))return result('review');
  return quote(text,hit?.at??0,finish+tail.length,value||0);
}

// An alternative for a chart of ONE change, distinct from the multi-edition
// reading on the main desk. An editor must decide if the graphic needs more.
export function singleAlt(c,r,l){
  const name=place(c.series,l),date=when(c,l),count=r.delta;
  ensure(count!==null,'missing');
  const detail=(count===0?pick(l,'No change','Sin cambios'):
    pick(l,count>0?'Up ':'Down ',count>0?'Subió en ':'Bajó en ')+num(Math.abs(count),l)+' '+unit(c,l,count));
  if(c.origin==='census')return pick(l,
    `${name} population, ${date}. ${detail} (${r.year} estimate).`,
    `Población de ${name}, ${date}. ${detail} (estimación de ${r.year}).`);
  return pick(l,`${name} (${c.series.unit}), ${date}. Net change ${sign(count,l)} (${r.year} edition).`,
    `${name} (${c.series.unit}), ${date}. Variación neta ${sign(count,l)} (edición ${r.year}).`);
}
export const readyText=(c,r,l)=>({caption:caption(c,r,l),alt:singleAlt(c,r,l)});
export function readField(c,key,original,l){
  ensure(c.ready&&fields.includes(key)&&['en','es'].includes(l),'invalid');
  const err=invalidCopy(original);ensure(!err,err);
  const text=clean(original);
  // Exact generated sentences bind dates, names and edition as well as
  // the count. All other input remains a quote, never a verified statement.
  const exact=c.rows.filter(r=>r.delta!==null).find(r=>clean(readyText(c,r,l)[key])===text);
  const read=exact?quote(text,0,text.length,exact.delta):readSimple(text,l,c);
  const {value}=read,target=c.now.delta;
  const years=value===null?[]:c.rows.filter(r=>r.delta===value).map(r=>r.year);
  const kind=value===null?read.kind:
    exact&&exact.year!==c.last?'dated':
    value===target?'match':value===0||target===0?'zero':
    Math.sign(value)!==Math.sign(target)?'opposite':'different';
  return {...read,text,kind,years,edition:exact?.year??null};
}
export function comparePair(c,original,l){
  const parts=Object.fromEntries(fields.map(key=>[key,readField(c,key,original[key],l)]));
  const a=parts.caption.value,b=parts.alt.value;
  const pair=a===null||b===null?'review':a===b?'agree':
    Math.sign(a)*Math.sign(b)<0?'opposite':'different';
  return {parts,pair,target:c.now.delta,proposal:readyText(c,c.now,l)};
}

// Re-reading compares content, not a lossy tokenization. Browser textareas
// already present a CRLF as LF. Keep the rest, including non-breaking spaces.
export function compareText(expected,seen){
  for(const v of [expected,seen])ensure(!invalidCopy(v),'content');
  const a=Array.from(expected.replace(/\r\n?/g,'\n')),b=Array.from(seen.replace(/\r\n?/g,'\n'));
  let start=0,end=0;
  while(start<a.length&&start<b.length&&a[start]===b[start])start++;
  const same=start===a.length&&start===b.length;
  while(end<Math.min(a.length,b.length)-start&&a[a.length-end-1]===b[b.length-end-1])end++;
  return {same,start,end,expected:a.slice(start,a.length-end).join(''),seen:b.slice(start,b.length-end).join('')};
}
