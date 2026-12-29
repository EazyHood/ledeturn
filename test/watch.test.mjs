import {test}from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {census,select}from '../docs/press/series.js';
import {example,header,readCSV}from '../docs/press/import.js';
import {jsonText,article}from '../docs/press/packet.js';
import {inspect,describe,overview,failed,samples}from '../docs/press/watch.js';
const db=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const one=points=>readCSV([header,...points.map(([y,d])=>[y,'Bay','visits','1999-09-01','2000-09-01',50,d===null?'':50+d].join(','))].join('\n'));
test('the watch starts at the saved caption year, not the first edition of its pair',()=>{
  for(const l of ['en','es'])for(const write of [jsonText,article]){
    const saved=select(db,'15-2023',2023,2024);
    const text=write(saved,l);
    const x=inspect(text,db);
    assert.equal(x.published,1028);
    assert.equal(x.latest,-3311);
    assert.equal(x.revision,-4339);
    assert.equal(x.review,true);
    assert.equal(x.reason,'flip');
    assert.deepEqual(x.saved,{key:'15-2023',first:2023,last:2024});
    assert.deepEqual(x.since,{key:'15-2023',first:2024,last:2026});
    assert.deepEqual(x.reversals,[2025]);
    assert.match(describe(x,l).notes[1],/2024 · \+1[.,]028 → 2026 · −3[.,]311/);
  }
});
test('a return or an interim event matters even after the original amount is restored',()=>{
  const saved=one([[2002,0],[2003,-11]]);
  const text=jsonText(select(saved,'local-1'),'en');
  const cases=[
    [[2004,8],[2005,-11],'return',[2004,2005],true],
    [[2004,-2],[2005,-11],'interim',[],true],
    [[2004,-11],[2005,-11],'same',[],false],
    [[2004,null],[2005,-11],'same',[],true],
    [[2004,-3],[2005,null],'missing',[],true],
    [[2004,-6],[2005,0],'level',[],true]
  ];
  for(const [a,b,reason,turns,review] of cases){
    const later=one([[2002,0],[2003,-11],a,b]);
    const result=inspect(text,later);
    assert.equal(result.reason,reason);
    assert.deepEqual(result.reversals,turns);
    assert.equal(result.review,review);
    assert.equal(result.gaps,a[1]===null||b[1]===null);
  }
  const gap=inspect(text,one([[2002,0],[2003,-11],[2006,11]]));
  assert.equal(gap.reason,'flip');
  assert.deepEqual(gap.reversals,[]);
  assert.deepEqual(gap.skipped,[[2003,2006]]);
  assert.equal(gap.gaps,true);
});
test('a historical gap is still visible when there is no newer edition',()=>{
  const book=readCSV(example);
  const saved=select(book,'local-2');
  const record=inspect(article(saved,'es'),book);
  assert.ok(record.review);
  assert.deepEqual(record.missing,[2023]);
  assert.equal(record.since,null);
  assert.equal(record.revision,null);
  assert.match(describe(record,'es').notes.join(' '),/Sin edición posterior.*Faltan datos · 2023/);
});
test('the mixed batch checks content, rejects changes and drops material that did not verify',()=>{
  const [past,amount,returning,latest]=samples(db,'es');
  assert.equal(inspect(amount,db).reason,'amount');
  assert.equal(inspect(returning,db).reason,'return');
  const names=[past,latest,past.replace('1.028','Other headline')];
  const items=names.map(source=>{try{return inspect(source,db)}catch{return failed()}});
  assert.equal(items[1].reason,'current');
  assert.deepEqual(overview(items),{count:3,unverified:1,newer:1,changed:1,reversals:1,gaps:0,review:2});
  assert.deepEqual(items[2],{match:false,review:true,reason:'unverified'});
  assert.doesNotMatch(JSON.stringify(items),/Other headline/);
  assert.throws(()=>overview([]),/count/);
  assert.throws(()=>overview(Array(51).fill(items[1])),/count/);
  assert.doesNotThrow(()=>overview(Array(50).fill(items[1])));
});
