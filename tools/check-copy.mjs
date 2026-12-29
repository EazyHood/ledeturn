#!/usr/bin/env node
// Offline edition check for a list of captions and text alternatives.
// Report row numbers and matching editions. Never echo input or path names.
import {readFileSync,statSync}from 'node:fs';
import {pathToFileURL}from 'node:url';
import {select,census,ensure}from '../docs/press/series.js';
import {readCSV,maxBytes,maxRows}from '../docs/press/import.js';
import {comparePair,fields,invalidCopy}from '../docs/press/paste.js';

export const header='language\tentity\tunit\tstart\tend\tedition\tcaption\talt';
const identity=(a,b,c,d)=>JSON.stringify([a,b,c,d]);
const ref=s=>identity(s.name,s.unit,s.start,s.end);
const needs=(line,reason)=>({line,result:'review',reason});

export function checklist(text,book){
  ensure(typeof text==='string'&&Buffer.byteLength(text,'utf8')<=maxBytes,'size');
  const lines=text.replace(/^\uFEFF/,'').replace(/\r?\n$/,'').split(/\r?\n/);
  ensure(lines.shift()===header,'header');
  ensure(lines.length>0&&lines.length<=maxRows,'size');
  const index=new Map(book.series.map(s=>[ref(s),s]));
  const rows=lines.map((line,i)=>{
    const cells=line.split('\t'),number=i+2;
    if(cells.length!==8||line.includes('\r'))return needs(number,'columns');
    const [language,name,unit,start,end,edition,caption,alt]=cells;
    if(!['en','es'].includes(language))return needs(number,'language');
    if(invalidCopy(caption)||invalidCopy(alt))return needs(number,'text');
    const series=index.get(identity(name.normalize('NFC'),unit.normalize('NFC'),start,end));
    if(!series)return needs(number,'series');
    const target=series.rows.find(r=>String(r.year)===edition);
    if(!target)return needs(number,'edition');
    if(target.delta===null)return needs(number,'missing');
    if(target===series.rows[0])return needs(number,'baseline');
    const c=select(book,series.key,series.rows[0].year,target.year);
    if(!c.ready)return needs(number,'missing');
    const {parts,pair}=comparePair(c,{caption,alt},language);
    const matches=fields.every(k=>parts[k].kind==='match');
    return {line:number,result:matches?'counts-match':'review',pair,intermediateGaps:c.incomplete,
      ...Object.fromEntries(fields.map(k=>[k,{status:parts[k].kind,years:parts[k].years}]))};
  });
  const review=rows.filter(x=>x.result==='review').length;
  return {format:'ledeturn/copy-check/1',summary:{total:rows.length,countsMatch:rows.length-review,review},rows};
}

function read(file){
  const stat=statSync(file);
  ensure(stat.isFile()&&stat.size<=maxBytes,'size');
  const bytes=readFileSync(file);
  ensure(bytes.length<=maxBytes,'size');
  return new TextDecoder('utf8',{fatal:true}).decode(bytes);
}
const usage='node tools/check-copy.mjs guide/copy-check.tsv [source.csv]';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const args=process.argv.slice(2);
    if(args.length<1||args.length>2)throw Error('usage');
    const book=args.length===2?readCSV(read(args[1])):census(JSON.parse(read(new URL('../docs/records/index.json',import.meta.url))));
    const report=checklist(read(args[0]),book);
    console.log(JSON.stringify(report,null,2));
    process.exitCode=report.summary.review?1:0;
  }catch(e){
    const reason=['usage','size','header'].includes(e.message)?e.message:'input';
    console.error(JSON.stringify({error:reason,usage}));
    process.exitCode=2;
  }
}
