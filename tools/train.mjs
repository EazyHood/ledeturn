import {features,projection,kinds}from '../docs/agents/language.js';
import {learn}from './phrases.mjs';
import {readFileSync,writeFileSync}from 'node:fs';
import assert from 'node:assert/strict';
assert.deepEqual(Object.keys(learn),kinds);
const samples=[];
for(const [intent,both]of Object.entries(learn)){
  for(const [i,values]of both.entries()){
    for(const text of values.split('|'))samples.push({intent,language:i?'es':'en',text});
  }
}
const freq=new Map();
for(const {text}of samples)for(const f of features(text).keys())freq.set(f,(freq.get(f)||0)+1);
const terms=Object.fromEntries([...freq].sort(([x],[y])=>x<y?-1:x>y?1:0).map(([f,n],i)=>[f,[i,+(1+Math.log((1+samples.length)/(1+n))).toFixed(5)]]));
const rows=samples.map(r=>[r.intent,r.language,projection(r.text,terms)]);
const output=JSON.stringify({format:'ledeturn/pencil/1',terms,rows})+'\n';
const file=new URL('../docs/agents/pencil.json',import.meta.url);
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),output);
else writeFileSync(file,output);
console.log(samples.length,'labeled samples across',kinds.length,'actions.',freq.size,'features.',output.length,'characters.');
