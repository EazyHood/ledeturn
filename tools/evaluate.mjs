import {plain,route,infer}from '../docs/agents/language.js';
import {learn} from './phrases.mjs';
import {challenge}from '../test/blind.mjs';
import {readFileSync}from 'node:fs';
import assert from 'node:assert/strict';
const original=new Set(Object.values(learn).flatMap(pair=>pair.flatMap(s=>s.split('|').map(plain))));
const model=JSON.parse(readFileSync(new URL('../docs/agents/pencil.json',import.meta.url)));
let total=0,raw=0,routed=0,detected=0;
for(const [intent,texts]of Object.entries(challenge))for(const [j,text]of texts.entries()){
  const language=j<3?'en':'es';
  assert.ok(!original.has(plain(text)));original.add(plain(text));
  const a=infer(model,text),b=route(model,text);
  total++;raw+=a.intent===intent;routed+=b.intent===intent;detected+=b.language===language;
  if(b.language!==language||b.intent!==intent)console.log(language,intent,'=>',b.language,b.intent,text);
}
console.log({total,raw,routed,detected});
