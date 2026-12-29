import {Engine}from '../runtime/engine.js';
import {parseExternalAgent}from '../runtime/kernel.js';
import {safeName}from '../runtime/runner.js';
import {ensure,ref,lang}from '../press/series.js';
import {route}from './language.js';
import {adapter,unwrap}from './adapter.js';
import {bind}from '../actions.js';
import {report,active}from './report.js';
import {agenda,parseReply}from '../archive/ledger.js';
import {allowedPeer,router,models,destinations}from './config.js';
import fingerprints from './fingerprints.js';
import {digest}from './verify.js';
const base=new URL('../',import.meta.url).href.slice(0,-1);
const local=new Set(['agent-manifest.json','ledeturn.network.json','links.json','agents/pencil.json'].map(x=>base+'/'+x));
const labels=new Set(['folio','reporter','reader','scout','shelf','ledger','website_compare','website_describe',
  'website_scan','website_assemble','website_confirm','website_howto','editions']);
const simple={credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'};
async function within(response,size){
  ensure(response.ok&&!response.redirected&&Number(response.headers.get('content-length')||0)<=size,'source');
  const bytes=await response.arrayBuffer();
  ensure(bytes.byteLength<=size,'source');return bytes;
}
// Install a destination allow list only in this turn's disposable worker.
// Peer GETs are fresh requests. Never forward a router header or prompt.
export function guardFetch(request,live){
  let tokens=26;
  return async function guarded(url,options={}){
    ensure(--tokens>=0,'limit');
    const target=new URL(typeof url==='string'?url:url.href,base+'/').href;
    const method=(options.method||'GET').toUpperCase();
    ensure(!live.finished,'session');
    if(target===router+'/chat/completions'){
      ensure(live.external&&method==='POST'&&live.book.origin==='census'&&--live.posts>=0,'provider');
      ensure(new Headers(options.headers).has('authorization'),'provider');
      try{return await request(target,{...options,...simple})}
      catch{throw Error('provider')}
    }
    ensure(method==='GET'&&!options.body,'source');
    const opts={...simple,method:'GET',signal:AbortSignal.timeout(10000)};
    if(local.has(target))return request(target,opts);
    ensure(live.book.origin==='census'&&live.permission===true&&live.topic==='proof'&&live.peer&&allowedPeer(base,live.peer),'permission');
    const path=destinations.find(d=>target===live.peer+'/'+d);
    ensure(path&&!live.visited.has(path),'peer');
    live.visited.add(path);
    try{
      const body=await within(await request(target,opts),72000);
      const cleaned=new TextDecoder('utf8',{fatal:true}).decode(body).replaceAll('\r\n','\n');
      ensure(await digest(new TextEncoder().encode(cleaned))===fingerprints[path],'ledger');
      live.confirmed.add(path);
      live.trace('read',path);
      return new Response(cleaned,{headers:{'content-type':'application/json'}});
    }catch(error){live.peerError=error.message==='ledger'?'ledger':'peer';throw Error(live.peerError)}
  };
}
class Desk extends Engine{
  constructor(setup,scope){
    super(setup);this.scope=scope;
  }
  async _compile(...params){
    const graph=await super._compile(...params),ctx=this.scope;
    const engine=ctx.external?graph.llm:ctx.adapter;
    const wrapper=Object.create(engine);
    wrapper.chat=async req=>{
      ensure(++ctx.invocations<=21,'limit');
      const reply=req.messages.findLast(m=>m.role==='tool'&&m.name===ctx.peerName);
      if(reply&&ctx.permission&&ctx.confirmed.size===destinations.length){
        const text=unwrap(reply.content);
        parseReply(text);
        ctx.received=text;
      }
      return engine.chat(req);
    };
    graph.llm=wrapper;
    return graph;
  }
}
export async function run(job,emit,ask){
  const {book,language,question,provider=null}=job;
  ensure(typeof question==='string'&&question.trim()&&question.length<=280,'query');
  const external=!!provider;
  if(external){
    ensure(book.origin==='census','private');
    ensure(provider.base===router&&models.includes(provider.model)&&typeof provider.key==='string'&&
      /^[\x21-\x7e]{12,1024}$/.test(provider.key),'key');
  }
  const original=globalThis.fetch,request=original.bind(globalThis);
  const answers=new Map();
  const live={book,external,posts:12,permission:false,peer:null,lookup:null,received:null,finished:false,
    invocations:0,confirmed:new Set(),visited:new Set(),
    trace:(kind,label)=>emit({type:'trace',kind,label}),
    save:(topic,value)=>answers.set(topic,value),
    obtain:async file=>{
      ensure(live.permission&&live.topic==='proof'&&/^NST-EST202[2-6]-ALLDATA\.csv$/.test(file),'source');
      return within(await request(base+'/records/'+file,{...simple,signal:AbortSignal.timeout(6500)}),99000);
    }
  };
  globalThis.fetch=guardFetch(request,live);
  try{
    const json=async name=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await within(await fetch(base+'/'+name),240000)));
    const model=await json('agents/pencil.json');
    const manifest=await json('agent-manifest.json');
    live.peer=manifest?.ledeturn?.archive;
    ensure(allowedPeer(base,live.peer),'peer');
    live.peerName=safeName(parseExternalAgent(live.peer+'/editions',base).agentName);
    const guess=route(model,question,lang(language));
    live.topic=guess.intent;live.language=job.explicit||live.topic==='prepare'?lang(language):guess.language;
    const c=active(job,question,live.topic);
    live.current=c;
    if(live.topic==='proof')live.lookup=agenda(c);
    live.unavailable=report('decline',c,book,live.language).message;
    live.adapter=adapter(live);
    live.trace('model',external?provider.model:'pencil-1');
    live.trace('intent',live.topic);
    bind(live);
    const engine=new Desk({originUrl:base,sandboxWorkerUrl:base+'/runtime/sandbox-worker.js',
      byokKey:external?provider.key:'',routerOverride:external?router:'',modelOverride:external?provider.model:''},live);
    engine.trace.addEventListener('event',e=>{
      const h=e.detail;
      if(h.phase!=='start')return;
      const name=h.kind==='agent'?h.agent:h.kind==='tool'?h.tool:null;
      const label=name===live.peerName?'editions':name;
      if(labels.has(label))live.trace(h.kind,label);
    });
    engine.onActionConfirm=async()=>false;
    let locked=false,cancelled=false;
    engine.onConsent=async info=>{
      if(locked||live.topic!=='proof'||info.kind!=='network'||info.peerOrigin!==new URL(live.peer).host||info.requestText!==live.lookup)return 'decline';
      locked=true;
      live.permission=(await ask({origin:live.peer,lookup:live.lookup,files:destinations,external,selection:ref(c)}))===true;
      cancelled=!live.permission;
      live.trace('vote',live.permission?'allowed':'cancelled');
      return live.permission?'allow':'decline';
    };
    const prompt=external?question+'\nDesk operation: '+live.topic+
      (live.lookup?'\nUse this exact public lookup and no other request: '+live.lookup:''):question;
    let final='';
    try{
      await engine.loadTop();
      final=await engine.run(prompt);
    }catch(error){
      if(cancelled)throw Error('permission');
      if(live.peerError)throw Error(live.peerError);
      if(external)throw Error('provider');
      throw error;
    }
    if(cancelled)throw Error('permission');
    if(live.peerError)throw Error(live.peerError);
    const topic=live.topic;
    let answer=answers.get(topic);
    if(live.topic==='decline'){
      answer=report('decline',c,book,live.language);
    }
    // Never substitute a different operation when a provider missed the request.
    if(topic==='proof')ensure(live.checked&&live.received&&live.permission,'mismatch');
    ensure(answer,'receipt');
    ensure(final&&typeof final==='string','receipt');
    // Only the site's structured result can mark a check complete or form a
    // draft. Provider prose is optional and never becomes chart data.
    return {...answer,topic,language:live.language,reference:ref(c),rows:topic==='proof'?live.checked:[],
      evidence:topic==='prepare'?{change:answers.get('change').message,description:answers.get('long').message}:null,
      remark:external&&live.topic!=='decline'&&final!==answer.message?String(final).split(provider.key).join('[redacted]').slice(0,1750):''};
  }finally{
    live.finished=true;globalThis.fetch=original;bind(null);
  }
}
