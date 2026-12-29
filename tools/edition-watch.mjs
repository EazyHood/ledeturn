#!/usr/bin/env node
// An offline check for a desk or a small publishing pipeline. Only process
// explicitly named files. Never follow links, rewrite files or execute HTML.
import {readFileSync,statSync}from 'node:fs';
import {parseArgs}from 'node:util';
import {census,pick,ensure}from '../docs/press/series.js';
import {readCSV,maxBytes}from '../docs/press/import.js';
import {inspect,describe,overview,failed,maxFiles,samples}from '../docs/press/watch.js';
function read(path){
  const info=statSync(path);
  ensure(info.isFile()&&info.size<=maxBytes,'file');
  const bytes=readFileSync(path);
  ensure(bytes.byteLength<=maxBytes,'file');
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
const usage=[
  'node tools/edition-watch.mjs [--es] [--json] [--csv data.csv] -- figure.html record.json ...',
  'node tools/edition-watch.mjs [--es] [--json] --example',
  '1–'+maxFiles+' files. 256 KiB each. Order matches the command. No file is modified.',
  'Exit codes   0 clear   1 review   2 unverified   64 usage   65 source unavailable'
].join('\n');
function main(){
  let opts,files;
  try{
    ({values:opts,positionals:files}=parseArgs({allowPositionals:true,strict:true,options:{
      es:{type:'boolean'},example:{type:'boolean'},json:{type:'boolean'},csv:{type:'string'},help:{type:'boolean',short:'h'}
    }}));
    if(opts.help){console.log(usage);return 0}
    ensure(opts.csv===undefined||!!opts.csv,'usage');
    ensure(opts.example?files.length===0&&!opts.csv:files.length&&files.length<=maxFiles,'usage');
  }catch{console.error(usage);return 64}
  const l=opts.es?'es':'en',t=(en,es)=>pick(l,en,es);
  let book;
  try{
    book=opts.csv?readCSV(read(opts.csv)):census(JSON.parse(read(new URL('../docs/records/index.json',import.meta.url))));
  }catch{console.error(t('Unable to read the source.','No se pudo leer la fuente.'));return 65}
  const items=opts.example?samples(book,l).map(text=>inspect(text,book)):files.map(path=>{
    try{return inspect(read(path),book)}catch{return failed()}
  });
  const counts=overview(items);
  if(opts.json)console.log(JSON.stringify({format:'ledeturn/checks/1',example:!!opts.example,counts,items},null,2));
  else{
    if(opts.example)console.log(t('Illustrative Census figures','Ejemplos con datos del censo'));
    for(const [i,x]of items.entries()){
      const {name,notes}=describe(x,l);
      console.log((i+1)+'.',x.review?t('REVIEW','REVISAR'):'OK','·',name);
      for(const line of notes)console.log('   '+line);
    }
    console.log(counts.review+'/'+counts.count,t('for review','para revisar'),'·',counts.unverified,t('unverified','sin verificar'));
    console.log(t('Checks this copy of the data and renderer only. Does not authenticate the author.',
      'Se usan estas copias de los datos y de LedeTurn. La autoría no se verifica.'));
  }
  return counts.unverified?2:counts.review?1:0;
}
process.exitCode=main();
