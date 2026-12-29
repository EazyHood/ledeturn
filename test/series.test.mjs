import {test}from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {census,select,editorialQueue} from '../docs/press/series.js';
import {readCSV,header,example} from '../docs/press/import.js';
const load=()=>JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url)));
const db=census(load());
const one=(rows)=>readCSV([header,...rows.map(([y,a,b])=>[y,'Harbor','visits','2001-01-01','2002-01-01',a,b].join(','))].join('\n'));
const compare=rows=>select(one(rows),'local-1');
test('255 resident windows, all release pairs and all independently published deltas',()=>{
  assert.equal(db.series.length,255);
  const releases=db.releases.map(r=>readFileSync(new URL('../docs/records/'+r.name,import.meta.url),'utf8').trim().split(/\r?\n/).map(row=>row.split(',')));
  let pairs=0;
  for(const s of db.series)for(const a of s.rows)for(const b of s.rows){
    if(a.year>=b.year)continue;
    const c=select(db,s.key,a.year,b.year);pairs++;
    assert.equal(c.rows.length,b.year-a.year+1);
    for(const r of c.rows){
      const table=releases[r.year-2022],cells=table[r.line-1];
      assert.equal(cells[3],s.code);
      assert.equal(cells[4],s.name);
      assert.equal(Number(cells[table[0].indexOf('NPOPCHG_'+s.end.slice(0,4))]),r.delta);
    }
  }
  assert.equal(pairs,1530);
});
test('a restored direction is not a stable story',()=>{
  const c=select(db,'15-2023');
  assert.equal(c.status,'return');assert.equal(c.adjustment,950);
  assert.deepEqual(c.turns,[2024,2025]);assert.deepEqual(c.rows.map(r=>r.delta),[-4261,1028,-2862,-3311]);
  assert.equal(c.opposite,false);
  const {cases,amount,turns,opposite,returned}=editorialQueue(db,c);
  assert.deepEqual([cases.length,amount,turns,opposite,returned],[51,51,8,7,1]);
  assert.equal(cases[0].series.name,'Hawaii');
  assert.equal(cases.find(c=>c.series.name==='Louisiana').now.delta,1);
  assert.equal(select(db,'36-2023',2023,2024).adjustment,135604);
});
test('a range includes its endpoints only once, rejects invalid or unknown pairs',()=>{
  const c=select(db,'15-2023',2024,2025);
  assert.deepEqual([c.old.delta,c.now.delta,c.status],[1028,-2862,'flip']);
  for(const [a,b]of [[2022,2026],[2024,2024],[2024,2027],[2024,2023],['2024',2026]])assert.throws(()=>select(db,'15-2023',a,b),/range/);
  assert.throws(()=>select(db,'72-2023'),/series/);
  const blob=load();blob.releases[3].url+='?update=1';assert.throws(()=>census(blob),/source/);
});
test('quoted entities, BOM, spaces, missing levels and no imputation',()=>{
  const book=readCSV('\ufeff'+example);
  assert.equal(book.series[0].name,'Pier 3, north');
  const a=select(book,'local-1'),b=select(book,'local-2'),c=select(book,'local-3');
  assert.equal(a.status,'flip');assert.equal(a.turns.length,0);assert.deepEqual(a.shifts,[2023,2024]);
  assert.equal(b.status,'amount');assert.equal(b.incomplete,true);assert.deepEqual(b.missing,[2023]);
  assert.equal(c.status,'missing');assert.equal(c.adjustment,null);assert.equal(c.ready,false);
  assert.deepEqual(readCSV(example.replaceAll('Pier 3, north','Dock ""A""')).series[0].name,'Dock "A"');
});
test('zero, reversals, interim amounts and omitted editions remain distinct',()=>{
  const probe=values=>compare(values.map((n,i)=>[2010+i,0,n]));
  for(const [values,tag]of [
    [[0,0],'same'],[[1,3,1],'interim'],[[-1,-2],'amount'],[[1,-1],'flip'],[[1,0],'level'],
    [[-1,0,-2],'return'],[[0,-1,0],'return'],[[0,null],'missing'],[[null,null],'missing'],
    [[0,null,0],'same'],[[-1,-1,1,-1],'return']
  ])assert.equal(probe(values).status,tag);
  assert.deepEqual(probe([-1,null,2]).turns,[]);
  assert.equal(probe([0,null,0]).incomplete,true);
  const skipped=compare([[2013,15,3],[2011,0,2]]);
  assert.deepEqual(skipped.skipped,[[2011,2013]]);
  assert.equal(skipped.opposite,true);assert.deepEqual(skipped.turns,[]);
});
test('reject an ambiguous source before replacing a desk',()=>{
  for(const [a,b,why]of [
    ['edition','version','header'],['2023','2022','duplicate'],['2023','FY03','year'],
    ['2020-10-01','2020-02-30','period'],['2020-10-01','2022-02-20','period'],
    ['150','2.34','number'],['112','1e6','number'],['150','+150','number'],
    ['112','00012','number'],['193','1000000000000','number'],['visits','calls','alone'],
    ['Jetty','=NOW()','label'],['Jetty','<b>place','label'],['Pier','Pier\u202E','label'],
    ['"Pier 3, north"','"Pier" 3','csv'],['"Pier 3, north"','Pier 3, north','csv'],
    ['"Pier 3, north"','"Pier\n3"','csv']
  ])assert.throws(()=>readCSV(example.replace(a,b)),e=>e.message===why&&Number.isInteger(e.row),b);
  assert.throws(()=>one(Array.from({length:13},(_,i)=>[2007+i,0,1])),/limit/);
  assert.throws(()=>readCSV('x'.repeat(262145)),/size/);
});
