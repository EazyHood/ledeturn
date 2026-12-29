#!/usr/bin/env node
// Read a LedeTurn packet on an offline machine. The HTML is never executed.
import {readFileSync,statSync}from 'node:fs';
import {census}from '../docs/press/series.js';
import {readCSV,maxBytes}from '../docs/press/import.js';
import {reopen}from '../docs/press/packet.js';
import {caption}from '../docs/press/copy.js';
const args=process.argv.slice(2);
const read=path=>{
  if(statSync(path).size>maxBytes)throw new Error('size');
  return new TextDecoder('utf8',{fatal:true}).decode(readFileSync(path));
};
try{
  if(args.length<1||args.length>2)throw new Error('usage');
  const book=args[1]?readCSV(read(args[1])):census(JSON.parse(read(new URL('../docs/records/index.json',import.meta.url))));
  const {casefile:c,language:l,latest}=reopen(read(args[0]),book);
  console.log('MATCH ·',caption(c,c.now,l));
  console.log('Editions',c.first,c.last,'· sign reversals',c.turns.length,'· missing',c.missing.length,'· gaps',c.skipped.length);
  if(latest)console.log('A later edition is available:',latest);
  console.log('Content matches this copy of the data and renderer. Authorship has not been verified.');
}catch(error){
  console.error('Could not reproduce this figure. Use the original LedeTurn HTML or JSON and its source edition(s).');
  console.error('Usage: node tools/check-figure.mjs <figure.html|record.json> [data.csv]');
  process.exitCode=1;
}
