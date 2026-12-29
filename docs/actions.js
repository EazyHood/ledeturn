import {ensure}from './press/series.js';
import {tier,read,explore}from './agents/config.js';
import {report}from './agents/report.js';
import {parseReply}from './archive/ledger.js';
import {verify}from './agents/verify.js';
let environment=null;
export function bind(env){environment=env}
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const enumType=values=>({type:'string',enum:values});
const text=limit=>({type:'string',minLength:1,maxLength:limit});
const result=object({heading:text(360),message:text(5200)});
const nil=object({});
function define(name,description,inputSchema,execute){
  return {name,description,inputSchema,outputSchema:result,availability:'local-only',effect:'read',timeoutMs:12500,execute};
}
export function catalog(host){
  const receipts=new Set();
  const receipt=topic=>{
    ensure(host&&!host.finished,'session');
    const output=report(topic,host.current,host.book,host.language);
    ensure(output.message.length<=5200&&output.heading.length<=360,'limit');
    receipts.add(topic);host.save(topic,output);
    return {heading:output.heading,message:output.message};
  };
  const normal=(name,desc,actions)=>define(name,desc,object({topic:enumType(actions)}),({topic})=>{
    ensure(actions.includes(topic),'topic');return receipt(topic);
  });
  return [
    normal('compare','Read edition-specific levels, arithmetic and limits for the selected span. Use change, turns, limits or math.',tier),
    normal('describe','Make the short alt label or the long verbal reading of the chart.',read),
    normal('scan','Across all series for this unit, date span and edition pair, find reversals or rank by absolute adjustment.',explore),
    define('assemble','Return a preview only after a change comparison and long description in this turn. The user alone decides about export.',nil,()=>{
      ensure(host?.topic==='prepare'&&receipts.has('change')&&receipts.has('long'),'draft');
      return receipt('prepare');
    }),
    define('confirm','Match public ledger rows with the selected table extract and the five snapshot files as applicable. Supply the archive reply as a JSON string.',object({rows:text(512)}),async({rows})=>{
      ensure(host?.topic==='proof'&&host.received===rows&&host.permission===true&&!receipts.has('proof'),'consent');
      host.checked=await verify(host.current,parseReply(rows),host.obtain);
      return receipt('proof');
    }),
    define('howto','Explain how to save, import or review a chart. No writes are available.',nil,()=>receipt('help'))
  ];
}
export function registerActions(registry){
  for(const action of catalog(environment))registry.register(action);
}
