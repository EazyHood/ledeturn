// When visited directly the archive runs the same public two-agent network.
// A composing publisher fetches only the three data artifacts.
import {Engine}from './runtime/engine.js';
import {adapter,unwrap}from '../agents/adapter.js';
import {parseReply}from './ledger.js';
import {ensure}from '../press/series.js';
const site=new URL('./',import.meta.url).href.replace(/\/$/,'');
const files=new Set(['agent-manifest.json','links.json','editions.network.json'].map(path=>site+'/'+path));
const request=fetch.bind(globalThis);
globalThis.fetch=async url=>{
  const dest=new URL(url,site+'/').href;
  ensure(files.has(dest),'source');
  const response=await request(dest,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8200)});
  ensure(response.ok&&!response.redirected&&Number(response.headers.get('content-length')||0)<72000,'source');
  return response;
};
let used=false;
self.onmessage=async ({data})=>{
  if(used)return;
  used=true;
  const model=adapter({lookup:data.query});
  class Reading extends Engine{
    async _compile(...params){
      const graph=await super._compile(...params);
      graph.llm=model;return graph;
    }
  }
  try{
    const engine=new Reading({originUrl:site,sandboxWorkerUrl:new URL('../runtime/sandbox-worker.js',import.meta.url).href});
    engine.onConsent=async()=>'decline';
    engine.onActionConfirm=async()=>false;
    await engine.loadTop();
    const output=await engine.run(data.query);
    self.postMessage({rows:parseReply(unwrap(output))});
  }catch{self.postMessage({error:true})}
};
