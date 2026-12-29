// One short-lived, user-initiated turn per worker. The page owns the
// decision and a wall-clock deadline. A second prompt gets a fresh worker.
import {run}from './runner.js';
let busy=false,answer=null;
const emit=data=>self.postMessage(data);
self.onmessage=async event=>{
  const {data}=event;
  if(data.type==='allow'&&answer){
    const settle=answer;answer=null;settle(data.value===true);return;
  }
  if(busy||data.type!=='start')return;
  busy=true;
  try{
    const result=await run(data.job,emit,prompt=>new Promise(resolve=>{
      answer=resolve;emit({type:'ask',prompt});
    }));
    emit({type:'ready',result});
  }catch(e){
    const reasons=['permission','unavailable','private','key','provider','mismatch','source','ledger','limit','query','range','place','series','ambiguous','missing','switch','draft','receipt','model','peer'];
    emit({type:'failed',code:reasons.includes(e.message)?e.message:'unavailable'});
  }
};
