import {test}from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {census,select,ref}from '../docs/press/series.js';
import {example,readCSV}from '../docs/press/import.js';
import {verify,digest}from '../docs/agents/verify.js';
import {active,report}from '../docs/agents/report.js';
import {catalog}from '../docs/actions.js';
import prints from '../docs/agents/fingerprints.js';
import {lookup,agenda,parseReply}from '../docs/archive/ledger.js';
const raw=file=>readFileSync(new URL('../docs/'+file,import.meta.url));
const db=census(JSON.parse(raw('records/index.json')));
const peer=JSON.parse(raw('archive/editions.network.json'));
const bank=Object.fromEntries(db.releases.map(r=>[r.name,raw('records/'+r.name)]));
const obtain=async file=>bank[file];
const prompt=peer.tools.find(t=>t.name==='ledger').instructions;
const c=select(db,'15-2023');
const expected=lookup(agenda(c),prompt);
test('archive has no executable tools, bridges, private context or outside capabilities',async()=>{
  for(const [file,target]of Object.entries(prints))assert.equal(await digest(raw('archive/'+file)),target);
  const site=JSON.parse(raw('archive/agent-manifest.json'));
  assert.equal(site.actions,undefined);
  assert.equal(site.coded_tools,undefined);
  assert.deepEqual(site.allowed_peers,[]);
  for(const t of peer.tools){
    assert.ok(t.tools.every(x=>x==='ledger'));
    for(const policy of Object.values(t.allow))assert.deepEqual(policy.sly_data,[]);
  }
  assert.throws(()=>lookup(agenda(c)+' extra',prompt),/query/);
  assert.throws(()=>lookup('STATE=72 END=2023 VINTAGES=2023-2026',prompt),/ledger/);
  assert.throws(()=>parseReply('[]'),/ledger/);
  const file=select(readCSV(example),'local-1');
  assert.throws(()=>agenda(file),/private/);
  await assert.rejects(verify(file,[],obtain),/private/);
});
test('every original level in every eligible window agrees with the independently serialized publisher and NPOPCHG',async()=>{
  const years=new Set();
  for(const s of db.series){
    const c=select(db,s.key);
    const a=await verify(c,lookup(agenda(c),prompt),obtain);
    assert.equal(a.length,c.rows.length);
    for(const item of a)years.add(item.year+'/'+s.key);
  }
  assert.equal(years.size,969);
});
test('refuse mismatched peer, stale extract, changed raw file and incomplete rows',async()=>{
  for(const [i,j]of [[0,0],[1,1],[2,2],[3,3]]){
    const rows=structuredClone(expected);rows[i][j]+=1;
    await assert.rejects(verify(c,rows,obtain),/mismatch/);
  }
  const draft=structuredClone(c);draft.rows[2].delta+=100;
  await assert.rejects(verify(draft,expected,obtain),/mismatch/);
  await assert.rejects(verify(c,expected,async f=>{const changed=Uint8Array.from(bank[f]);changed[0]=33;return changed}),/source/);
  await assert.rejects(verify(c,expected.slice(2),obtain),/mismatch/);
});
test('a peer receipt requires the approved result. A draft requires both internal readings',async()=>{
  const called=[],host={book:db,topic:'prepare',language:'en',current:c,obtain,save:(key,x)=>called.push(key)};
  const entries=catalog(host);
  assert.ok(entries.every(t=>t.effect==='read'&&t.availability==='local-only'));
  const by=name=>entries.find(e=>e.name===name).execute;
  assert.throws(()=>by('assemble')(),/draft/);
  by('compare')({topic:'change'});
  assert.throws(()=>by('assemble')(),/draft/);
  by('describe')({topic:'long'});
  assert.match(by('assemble')().message,/3,311/);
  assert.deepEqual(called,['change','long','prepare']);
  host.topic='proof';
  const rows=JSON.stringify(expected);
  await assert.rejects(by('confirm')({rows}),/consent/);
  host.permission=true;
  await assert.rejects(by('confirm')({rows}),/consent/);
  host.received=rows;
  await assert.rejects(by('confirm')({rows:'[]'}),/consent/);
  assert.match((await by('confirm')({rows})).message,/all 4 rows/);
  assert.equal(host.checked.length,4);
  await assert.rejects(by('confirm')({rows}),/consent/);
});
test('names, edition filters and scoped recommendations',()=>{
  const job={book:db,selection:ref(c)};
  assert.equal(active(job,'Compare West Virginia','change').series.code,'54');
  assert.equal(active(job,'Dime qué pasó en Nueva York','change').series.code,'36');
  assert.equal(active(job,'Compare Hawaii 2023 to 2026','change').series.code,'15');
  assert.throws(()=>active(job,'Compare New York and Hawaii','change'),/ambiguous/);
  assert.throws(()=>active(job,'Compare Hawaii 2012 to 2013','change'),/range/);
  assert.throws(()=>active(job,'Prepare for California','prepare'),/switch/);
  const scan=report('scan',c,db,'en'),largest=report('largest',c,db,'es');
  assert.equal(scan.links.length,8);assert.equal(scan.links[0].label,'Hawaii');
  assert.equal(largest.links[0].label,'Florida');
  assert.equal(largest.links[0].change,182379);
  assert.equal(largest.links[1].label,'Nueva York');
  assert.equal(largest.links[1].change,169167);
});
