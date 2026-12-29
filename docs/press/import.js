import {ensure,row} from './series.js';
export const header='edition,entity,unit,start,end,before,after';
export const maxBytes=256*1024;
export const maxRows=1000;
export const example=header+'\r\n'+[
  '2022,"Pier 3, north",visits,2020-10-01,2021-10-01,150,112',
  '2023,"Pier 3, north",visits,2020-10-01,2021-10-01,120,120',
  '2024,"Pier 3, north",visits,2020-10-01,2021-10-01,99,147',
  '2022,Jetty,visits,2020-10-01,2021-10-01,150,193',
  '2023,Jetty,visits,2020-10-01,2021-10-01,151,',
  '2024,Jetty,visits,2020-10-01,2021-10-01,153,163',
  '2022,Light House,visits,2020-10-01,2021-10-01,38,41',
  '2023,Light House,visits,2020-10-01,2021-10-01,,',
  '2024,Light House,visits,2020-10-01,2021-10-01,40,'
].join('\r\n')+'\r\n';
// Single-line records keep a printed line reference unambiguous.
function cells(raw,line){
  const result=[];
  let mode='start',value='';
  ensure(raw.length>0&&raw.length<=512&&!raw.includes('\r'),'csv',line);
  for(let i=0;i<=raw.length;i++){
    const c=i===raw.length?',':raw[i];
    if(mode==='quote'){
      if(c==='"'&&raw[i+1]==='"'){i++;value+='"'}
      else if(c==='"')mode='closed';
      else value+=c;
    }else if(c===','){
      result.push(value);value='';mode='start';
    }else if(c==='"'&&mode==='start')mode='quote';
    else{
      ensure(mode!=='closed'&&c!=='"','csv',line);
      mode='text';value+=c;
    }
  }
  ensure(mode==='start'&&result.length===7,'csv',line);
  return result;
}
export function label(text,limit){
  return typeof text==='string'&&text.length<=limit&&text===text.trim()&&
    text===text.normalize('NFC')&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,()“”'"·&%+’¡!¿?°:/_-]*$/u.test(text);
}
export function date(s){
  if(typeof s!=='string'||!/^[1-9][0-9]{3}-\d\d-\d\d$/.test(s))return false;
  const d=new Date(s+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
}
const normalize=s=>s.normalize('NFC');
export function readCSV(text){
  ensure(typeof text==='string'&&text.length<=maxBytes&&new TextEncoder().encode(text).length<=maxBytes,'size');
  const lines=text.replace(/^\uFEFF/,'').replace(/\r?\n$/,'').split(/\r?\n/);
  ensure(lines.shift()===header,'header',1);
  ensure(lines.length>=2&&lines.length<=maxRows,'size');
  const entries=new Map();
  for(const [i,raw] of lines.entries()){
    const line=i+2;
    const [edition,name,unit,start,end,before,after]=cells(raw,line).map(normalize);
    ensure(/^[1-9]\d{3}$/.test(edition),'year',line);
    ensure(label(name,64)&&label(unit,26),'label',line);
    ensure(date(start)&&date(end)&&start<end,'period',line);
    const identity=JSON.stringify([name,unit,start,end]);
    if(!entries.has(identity)){
      entries.set(identity,{key:'local-'+(entries.size+1),code:null,name,unit,start,end,rows:[]});
    }
    const s=entries.get(identity);
    ensure(s.rows.length<12,'limit',line);
    ensure(!s.rows.some(r=>r.year===+edition),'duplicate',line);
    function integer(value){
      if(value==='')return null;
      ensure(/^(0|-?[1-9]\d{0,11})$/.test(value),'number',line);
      return +value;
    }
    s.rows.push(row(+edition,integer(before),integer(after),line));
  }
  const series=Array.from(entries.values());
  for(const s of series){
    ensure(s.rows.length>1,'alone',s.rows[0].line);
    s.rows.sort((a,b)=>a.year-b.year);
  }
  return {origin:'desk',releases:[],series};
}
export async function readLocal(file){
  ensure(file&&Number.isInteger(file.size)&&file.size<=maxBytes,'size');
  const buf=await file.arrayBuffer();
  try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}
  catch{throw new Error('encoding')}
}
