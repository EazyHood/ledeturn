// In-memory request sink. Nothing in this test contacts a model or a peer.
import {test}from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {guardFetch,run}from '../docs/agents/runner.js';
import {models,router,destinations,published}from '../docs/agents/config.js';
import {readCSV,example}from '../docs/press/import.js';
const fixture=()=>({
  topic:'proof',peer:published,book:{origin:'census'},external:false,posts:1,
  permission:false,visited:new Set(),confirmed:new Set(),trace:()=>{}
});
const fake={method:'POST',headers:{Authorization:'Bearer sample-placeholder'},body:'{}'};
const api=router+'/chat/completions';
const peer=published+'/agent-manifest.json';
test('private files cannot opt into hosted inference or a source cross-check',async()=>{
  const original=globalThis.fetch;
  const provider={base:router,model:models[0],key:'sample-placeholder'};
  await assert.rejects(run({book:readCSV(example),question:'Read the chart',provider}),/private/);
  assert.equal(globalThis.fetch,original);
  const state=fixture();state.book=readCSV(example);
  const calls=[],fetch=guardFetch(async u=>calls.push(u),state);
  await assert.rejects(fetch(peer),/permission/);
  state.external=true;state.permission=true;
  await assert.rejects(fetch(peer),/permission/);
  await assert.rejects(fetch(api,fake),/provider/);
  assert.deepEqual(calls,[]);
});
test('only a confirmed look-up can load the pinned archive, once and without caller context',async()=>{
  const state=fixture(),calls=[];
  const fetch=guardFetch(async(url,options)=>{
    calls.push({url,options});
    const path=url.slice(published.length+1);
    return new Response(readFileSync(new URL('../docs/archive/'+path,import.meta.url)));
  },state);
  await assert.rejects(fetch(peer),/permission/);
  state.permission=true;
  state.topic='change';
  await assert.rejects(fetch(peer),/permission/);
  state.topic='proof';
  await assert.rejects(fetch(peer+'?query=example'),/peer/);
  await assert.rejects(fetch(peer,fake),/source/);
  assert.equal(calls.length,0);
  for(const path of destinations){
    const address=published+'/'+path;
    const r=await fetch(address,{headers:fake.headers,credentials:'include'});
    assert.equal(r.ok,true);
    assert.ok(await r.json());
    await assert.rejects(fetch(address),/peer/);
  }
  assert.deepEqual(Array.from(state.confirmed),destinations);
  assert.equal(calls.length,destinations.length);
  for(const {options:o} of calls){
    assert.equal(o.method,'GET');
    assert.equal(o.credentials,'omit');
    assert.equal(o.referrerPolicy,'no-referrer');
    assert.equal(o.redirect,'error');
    assert.equal(o.body,undefined);assert.equal(o.headers,undefined);
  }
});
test('an incomplete or changed ledger is never confirmed',async()=>{
  for(const [payload,expected] of [['{}',/ledger/],['x'.repeat(72001),/peer/]]){
    const state=fixture();state.permission=true;
    const guarded=guardFetch(async()=>new Response(payload),state);
    await assert.rejects(guarded(peer),expected);
    assert.equal(state.confirmed.size,0);
  }
});
test('an optional provider gets a scoped POST only during the chosen turn',async()=>{
  const state=fixture(),calls=[];
  const guarded=guardFetch(async(u,o)=>{calls.push([u,o]);return new Response('{}')},state);
  await assert.rejects(guarded(api,fake),/provider/);
  state.external=true;
  await assert.rejects(guarded(api),/provider/);
  await guarded(api,fake);
  await assert.rejects(guarded(api,fake),/provider/);
  state.finished=true;
  await assert.rejects(guarded(api,fake),/session/);
  assert.equal(calls.length,1);
  const [[u,o]]=calls;
  assert.equal(u,api);assert.equal(o.credentials,'omit');
  assert.equal(o.redirect,'error');assert.equal(o.method,'POST');
  assert.equal(o.referrerPolicy,'no-referrer');assert.deepEqual(o.headers,fake.headers);
});
