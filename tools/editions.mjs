#!/usr/bin/env node
// Single-run summary for a newsroom or a data journalism class.
// Local files only. Standard output carries the report.
import {statSync,readFileSync}from 'node:fs';
import {census,select}from '../docs/press/series.js';
import {readCSV,maxBytes}from '../docs/press/import.js';
const option=process.argv.slice(2);
try{
  const json=option.includes('--json');
  const files=option.filter(x=>x!=='--json');
  if(files.length>1||option.length>2)throw Error('usage');
  if(files[0]&&statSync(files[0]).size>maxBytes)throw Error('size');
  const data=files[0]?readCSV(new TextDecoder('utf8',{fatal:true}).decode(readFileSync(files[0]))):
    census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
  const totals={series:0,values:0,revised:0,opposite:0,returned:0,directReversal:0,incomplete:0,missingEndpoint:0};
  const review=[];
  for(const series of data.series){
    const c=select(data,series.key);
    totals.series++;totals.values+=c.rows.filter(r=>r.delta!==null).length;
    totals.revised+=c.ready&&c.adjustment!==0;
    totals.opposite+=c.opposite;
    totals.returned+=c.returned;
    totals.directReversal+=c.turns.length>0;
    totals.incomplete+=c.incomplete;
    totals.missingEndpoint+=!c.ready;
    review.push({name:series.name,unit:series.unit,start:series.start,end:series.end,first:c.first,last:c.last,
      previous:c.old.delta,updated:c.now.delta,revision:c.adjustment,condition:c.status,
      reversalEditions:c.turns,missing:c.missing,skipped:c.skipped});
  }
  if(json)console.log(JSON.stringify({format:'ledeturn/audit/1',origin:data.origin,totals,review},null,2));
  else{
    console.log('Earliest to latest supplied editions per series');
    console.table(totals);
    console.log('Series in which the initial direction returned after a different intermediate direction');
    for(const item of review.filter(r=>r.condition==='return'))console.log(item.name,item.start,item.end,item.previous,'→',item.updated);
  }
}catch{
  console.error('Could not read this input. Usage: node tools/editions.mjs [data.csv] [--json]');
  process.exitCode=1;
}
