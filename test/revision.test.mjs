import {test}from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {census,select}from '../docs/press/series.js';
import {readCSV,header}from '../docs/press/import.js';
import {jsonText,article}from '../docs/press/packet.js';
import {samples,overview}from '../docs/press/watch.js';
import {beforeAfter,choiceOK,decide,proof,direction,action,calcs,head,summaryText,toSheet}from '../docs/press/revision.js';
const publicBook=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const book=(points)=>readCSV([header,...points.map(([y,x,z])=>[y,'West & East','visits','2018-01-01','2019-01-01',x,z].join(','))].join('\r\n'));
const rows=[[2022,80,82],[2023,90,100]];
const text=jsonText(select(book(rows),'local-1'),'es');
test('same total change can mask lasting or transient revisions to both levels',()=>{
  for(const future of [[[2024,140,150]],[[2024,140,150],[2025,90,100]]]){
    const entry=proof(text,book([...rows,...future]));
    assert.equal(entry.check.match,true);
    assert.equal(entry.check.reason,'same');
    assert.equal(entry.check.review,true);
    assert.deepEqual(entry.check.changedLevels,[2024]);
    assert.equal(overview([entry.check]).changed,0);
    assert.match(direction(entry,'en'),/Revised levels/);
    assert.match(action(entry,'es'),/Revisa la tabla.*2024/);
    assert.match(calcs(entry,'en'),/150 − 140 = \+10/);
    assert.match(calcs(entry,'en'),/100 − 90 = \+10/);
    const html=toSheet([entry],'en',false);
    assert.match(html,/West &amp; East/);
    assert.match(html,/lang="es"/);
    assert.doesNotMatch(html,/West & East|Practice records/);
  }
  const stable=proof(text,book([...rows,[2024,90,100]]));
  assert.deepEqual(stable.check.changedLevels,[]);
  assert.equal(stable.check.review,false);
});
test('handoffs retain the saved language and restart from the actual saved edition',()=>{
  for(const l of ['en','es']){
    const records=samples(publicBook,l);
    const items=records.map(s=>proof(s,publicBook));
    assert.deepEqual(items.map(r=>r.choice),Array(4).fill('pending'));
    assert.deepEqual(items.map(r=>r.next?.first),[2024,2025,2023,undefined]);
    assert.deepEqual(items.map(r=>r.next?.last),[2026,2026,2026,undefined]);
    assert.deepEqual(items.map(r=>r.check.published),[1028,-2862,-1647,-3311]);
    assert.equal(items[3].check.review,false);
    assert.ok(!choiceOK(items[3],'follow'));
    assert.equal(head(items[0],l).startsWith(l==='en'?'Hawaii':'Hawái'),true);
    assert.match(summaryText(items[0],l),/2024 · \+1[.,]028 → 2026 · −3[.,]311/);
    const same=proof(article(select(publicBook,'15-2023',2023,2024),l),publicBook);
    assert.deepEqual(same,items[0]);
    decide(items[0],'follow');decide(items[1],'hold');decide(items[3],'clear');
    const copy=toSheet(items,'en',true);
    assert.ok(copy.indexOf('Edit copy')<copy.indexOf('Check sources'));
    assert.equal(copy.split('Possible revision · ').length-1,3);
    assert.match(copy,/Practice records/);
    assert.match(copy,/3 \/ 4/);
    assert.match(copy,/STATE 15 · SUMLEV 040 · line 27/);
    assert.match(copy,/1,434,432 − 1,437,743 = −3,311/);
    assert.match(copy,/−1,647|−1\.647/);
    assert.doesNotMatch(copy,/<script|href=|src=|<iframe|<form/);
    assert.equal(items[0].earlier.text.current,items[0].next.text.earlier);
    assert.match(copy,new RegExp('lang="'+l+'"'));
  }
});
test('incomplete and unmatched items cannot become silent approvals',()=>{
  const gap=proof(text,book([...rows,[2024,-3,null]]));
  assert.equal(gap.check.gaps,true);assert.equal(gap.next,null);
  assert.throws(()=>decide(gap,'clear'));assert.throws(()=>decide(gap,'follow'));
  assert.match(calcs(gap,'es'),/sin datos/);
  assert.match(toSheet([gap],'en',false),/No proposed wording/);
  const x=proof(text+'SENTINEL',publicBook);
  assert.deepEqual(x,{check:{match:false,review:true,reason:'unverified'},choice:'pending'});
  assert.ok(choiceOK(x,'hold'));assert.throws(()=>decide(x,'follow'));
  assert.throws(()=>decide(x,'clear'));assert.throws(()=>decide(x,'something'));
  assert.doesNotMatch(toSheet([x],'es',false),/SENTINEL|West|East/);
  assert.throws(()=>toSheet([],'es',true));
  assert.throws(()=>toSheet([x],'zz',true));
  assert.throws(()=>toSheet([...Array(51).fill(x)],'es',true));
  assert.equal(toSheet(Array(50).fill(x),'en',false).split('<article>').length,51);
});

test('emphasis preserves punctuation, signed values, names and whitespace',()=>{
  const plain=s=>s.replaceAll(/<\/?mark>/g,'');
  const [a,b]=beforeAfter('Hawaii rose by 1,028 in 2024.','Hawaii fell by 3,311 in 2026.');
  assert.equal(a,'Hawaii <mark>rose</mark> by <mark>1,028</mark> in <mark>2024</mark>.');
  assert.equal(b,'Hawaii <mark>fell</mark> by <mark>3,311</mark> in <mark>2026</mark>.');
  assert.deepEqual(beforeAfter('X  −1.000,32','X  +1.000,32'),['X  <mark>−1.000,32</mark>','X  <mark>+1.000,32</mark>']);
  assert.deepEqual(beforeAfter('<x & «y»>','<x & «z»>').map(plain),['&lt;x &amp; «y»&gt;','&lt;x &amp; «z»&gt;']);
  for(const l of ['es','en']){
    for(const file of samples(publicBook,l)){
      const r=proof(file,publicBook);
      if(!r.next)continue;
      for(const k of ['current','short','description']){
        const pair=[r.earlier.text[k],r.next.text[k]];
        assert.deepEqual(beforeAfter(...pair).map(plain),pair);
      }
      const result=beforeAfter(r.earlier.text.current,r.next.text.current);
      assert.equal(result[0].includes('<mark>2022</mark>'),false);
    }
  }
});
