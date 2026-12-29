import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {census,select} from '../docs/press/series.js';
import {example,readCSV,maxBytes}from '../docs/press/import.js';
import {alt,reading,sign,sourceText,caption,math}from '../docs/press/copy.js';
import {scale}from '../docs/press/figure.js';
import {article,jsonText,reopen,filename}from '../docs/press/packet.js';
const db=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const c=select(db,'15-2023',2023,2024);
test('edition-specific arithmetic, fields and short text',()=>{
  assert.match(caption(c,c.now,'es'),/Hawái subió en 1\.028 habitantes del 1 de julio de 2022 al 1 de julio de 2023/);
  assert.match(alt(c,'en'),/−4,261 \(2023\) and \+1,028 \(2024\)/);
  assert.equal(math(c.old,'es'),'1.435.138 − 1.439.399 = −4.261');
  assert.equal(sourceText(c,c.old,'en'),'NST-EST2023-ALLDATA.csv · STATE 15 · SUMLEV 040 · line 27 · POPESTIMATE2023 − POPESTIMATE2022');
  assert.match(caption(select(db,'22-2023'),select(db,'22-2023').now,'en'),/by 1 resident from/);
  assert.equal(scale(c),4500);
});
test('a checked figure can be reopened against a later edition',()=>{
  for(const make of [jsonText,article]){
    const source=make(c,'es');
    const file=reopen(source.replaceAll('\n','\r\n'),db);
    assert.deepEqual(file.casefile,c);
    assert.equal(file.latest,2026);
    assert.equal(file.language,'es');
    for(const [from,to] of [['1.028','1.128'],['"line": 27','"line": 29'],['ALLDATA','B'],['Hawái','Hawai']]){
      assert.throws(()=>reopen(source.replace(from,to),db),/different/);
    }
    assert.throws(()=>reopen(source,readCSV(example)),/origin/);
  }
});
test('visible HTML is checked, including any changed wording and injected controls',()=>{
  const html=article(c,'en');
  assert.doesNotMatch(html,/<script|<iframe|<object|<link|url\(/i);
  assert.throws(()=>reopen(html.replace('<main>','<main><button>New</button>'),db),/different/);
  assert.throws(()=>reopen(html.replace('2023 → 2024','2023 → 2026'),db),/different/);
  assert.match(html,/role="img" aria-label=/);
  assert.equal((html.match(/scope="row"/g)||[]).length,2);
});
test('the file ceiling is measured in UTF-8 bytes for both input paths',()=>{
  const exact='ó'.repeat(maxBytes/2);
  assert.throws(()=>reopen(exact,db),/packet/);
  assert.throws(()=>readCSV(exact),/header/);
  for(const tooLarge of [exact+'!', 'x'.repeat(maxBytes+1), '界'.repeat(Math.ceil(maxBytes/3))]){
    assert.throws(()=>reopen(tooLarge,db),/size/);
    assert.throws(()=>readCSV(tooLarge),/size/);
  }
});
test('all 1,530 comparisons in both languages round trip with the documented record',()=>{
  let i=0;
  for(const s of db.series)for(const a of s.rows)for(const b of s.rows)if(a.year<b.year){
    const c=select(db,s.key,a.year,b.year);
    for(const l of ['en','es']){
      const text=jsonText(c,l);
      assert.equal(reopen(text,db).casefile.adjustment,c.adjustment);
      const page=article(c,l);
      assert.ok(new TextEncoder().encode(page).length<=maxBytes);
      assert.ok(!/(?:NaN|undefined|Infinity|\\u0000)/.test(page));
      assert.equal(reopen(page,db).latest,b.year===2026?null:2026);
      assert.ok(reading(c,l).includes(sign(c.now.delta,l)));
      i++;
    }
  }
  assert.equal(i,3060);
});
test('private filenames separate series without repeating the newsroom labels',()=>{
  const original=readCSV(example);
  const pier=select(original,'local-1');
  const jetty=select(original,'local-2');
  assert.notEqual(filename(pier,'es'),filename(jetty,'es'));
  assert.match(filename(jetty,'es'),/^ledeturn-local-2-2021-10-01-2022-2024-es$/);
  assert.equal(filename(c,'en'),'ledeturn-15-2023-07-01-2023-2024-en');
  const update='2025,Jetty,visits,2020-10-01,2021-10-01,155,167';
  const atEnd=readCSV(example+update);
  const moved=readCSV(example.replace('2022,Jetty',update+'\r\n2022,Jetty'));
  for(const render of [article,jsonText]){
    const source=render(jetty,'es');
    assert.equal(reopen(source,atEnd).latest,2025);
    assert.throws(()=>reopen(source,moved),/different/);
  }
});
test('local rows, quoted punctuation and gaps are retained with the original source',()=>{
  const local=readCSV(example.replaceAll('Jetty','West & East'));
  const record=select(local,'local-2');
  const html=article(record,'es');
  assert.match(html,/West &amp; East/);
  assert.match(html,/Faltan datos en 2023/);
  assert.deepEqual(reopen(html,local).casefile,record);
  assert.throws(()=>article(select(local,'local-3'),'es'),/missing/);
  assert.throws(()=>reopen(html,readCSV(example)),/window/);
  assert.throws(()=>reopen(html,readCSV(example.replaceAll('Jetty','West & East').replace('193','192'))),/different/);
});
