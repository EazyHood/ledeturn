import {route,infer}from '../docs/agents/language.js';
import {newsroom}from '../test/newsroom.mjs';
import {readFileSync}from 'node:fs';
const model=JSON.parse(readFileSync(new URL('../docs/agents/pencil.json',import.meta.url)));
let total=0,raw=0,routed=0,detected=0;
for(const [intent,texts]of Object.entries(newsroom))for(const [j,text]of texts.entries()){
  const language=j<2?'en':'es';
  const a=infer(model,text),b=route(model,text);
  total++;raw+=a.intent===intent;routed+=b.intent===intent;detected+=b.language===language;
  if(b.language!==language||b.intent!==intent)console.log(language,intent,j+1,'=>',b.language,b.intent);
}
console.log({total,raw,routed,detected});
