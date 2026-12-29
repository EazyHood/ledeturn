// Reference runner chat() adapter. Routing is local. The network graph
// determines which agents and actions are reachable on the current step.
import {ensure}from '../press/series.js';
import {tier,read,explore}from './config.js';
import {lookup,parseReply,agenda,prefix}from '../archive/ledger.js';
export function unwrap(text){
  try{return JSON.parse(text)?.text??text}catch{return text}
}
export function adapter(scope){
  let count=0;
  function invoke(name,args,has){
    ensure(has(name),'tool');
    ensure(++count<=19,'limit');
    return {content:'',toolCalls:[{id:'pencil'+count,type:'function',function:{name,arguments:JSON.stringify(args)}}]};
  }
  return {publisherFunded:false,mock:false,async chat({messages,tools,onContentDelta,signal}){
    ensure(!signal?.aborted,'aborted');
    const at=messages.findLastIndex(m=>m.role==='user');
    const req=messages[at]?.content;
    const toolsUsed=messages.slice(at+1).filter(m=>m.role==='tool');
    const last=toolsUsed.at(-1);
    const has=name=>tools?.some(t=>t.function.name===name);
    const call=(name,args={})=>invoke(name,args,has);
    const delegate=(name,request=req)=>call(name,{request});
    const said=content=>{
      ensure(typeof content==='string'&&content.trim()&&content.length<=6000,'reply');
      if(onContentDelta)for(let k=0;k<content.length;k+=52)onContentDelta(content.slice(k,k+52));
      return {content,toolCalls:[]};
    };
    const system=messages[0].content;
    if(system.startsWith(prefix)){
      ensure(req===scope.lookup,'query');
      return said(JSON.stringify(lookup(req,system)));
    }
    if(has('ledger')){
      ensure(req===scope.lookup,'query');
      if(!last)return delegate('ledger');
      ensure(last.name==='ledger','ledger');
      return said(JSON.stringify(parseReply(unwrap(last.content))));
    }
    const topic=scope.topic;
    if(last?.name?.startsWith('website_')){
      const result=JSON.parse(last.content);
      ensure(result.status==='succeeded'&&typeof result.result?.message==='string','receipt');
      return said(result.result.message);
    }
    if(has('reporter')){
      if(last){
        if(last.name===scope.peerName){
          const reply=unwrap(last.content);
          parseReply(reply);
          return call('website_confirm',{rows:reply});
        }
        ensure(['reporter','reader','scout'].includes(last.name),'tool');
        if(topic==='prepare'){
          if(last.name==='reporter')return delegate('reader','Read the entire chart');
          if(last.name==='reader')return call('website_assemble');
          throw Error('draft');
        }
        return said(unwrap(last.content));
      }
      if(tier.includes(topic))return delegate('reporter');
      if(read.includes(topic))return delegate('reader');
      if(explore.includes(topic))return delegate('scout');
      if(topic==='help')return call('website_howto');
      if(topic==='proof')return delegate(scope.peerName,scope.lookup);
      if(topic==='prepare')return delegate('reporter','What changed?');
      return said(scope.unavailable);
    }
    if(has('website_compare'))return call('website_compare',{topic:topic==='prepare'?'change':topic});
    if(has('website_describe'))return call('website_describe',{topic:topic==='prepare'?'long':topic});
    if(has('website_scan'))return call('website_scan',{topic});
    throw Error('tool');
  }};
}
