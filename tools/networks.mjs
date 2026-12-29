// Build a portable public agent pair. The second site contains only data
// and instructions. Its extraction code does not consume the desk index.
import {readFileSync,writeFileSync,copyFileSync}from 'node:fs';
import {createHash}from 'node:crypto';
import {prefix,lead}from '../docs/archive/ledger.js';
import {published,router,models}from '../docs/agents/config.js';
import assert from 'node:assert/strict';
const at=file=>new URL('../docs/'+file,import.meta.url);
const check=process.argv.includes('--check');
function publish(path,value){
  const text=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n';
  if(check)assert.equal(readFileSync(at(path),'utf8'),text,path);
  else writeFileSync(at(path),text);
  return createHash('sha256').update(text).digest('hex');
}
const table={};
for(let year=2022;year<=2026;year++){
  const file='records/NST-EST'+year+'-ALLDATA.csv';
  const list=readFileSync(at(file),'utf8').trim().split(/\r?\n/);
  const fields=list[0].split(',');
  const data={};
  for(const [index,line]of list.entries()){
    if(!index||!line.startsWith('040,'))continue;
    const values=line.split(',');
    const code=values[3];
    if(code==='72')continue;
    assert.ok(/^\d\d$/.test(code)&&!Object.hasOwn(data,code));
    const row=[index+1];
    for(let j=2020;j<=year;j++){
      const k=fields.findIndex(f=>f==='POPESTIMATE'+j);
      assert.ok(k>0&&/^\d+$/.test(values[k]));row.push(parseInt(values[k],10));
    }
    data[code]=row;
  }
  assert.equal(Object.keys(data).length,51);
  table[year]=data;
}
const params={type:'object',properties:{request:{type:'string',description:'A single question in the visitor’s language, or a fixed public lookup as directed.'}},required:['request'],additionalProperties:false};
const allow={to_downstream:{sly_data:[]},from_downstream:{sly_data:[]},to_upstream:{sly_data:[]}};
function agent(name,description,instructions,tools=[]){
  return {name,function:{description,parameters:params},instructions,tools,allow};
}
const wire=published+'/editions';
const labels=['compare','describe','scan','assemble','confirm','howto'];
const desk={
  name:'ledeturn',front:'folio',brand:'LedeTurn',
  description:'Check a fixed-period caption across releases, find reversals, and draft a new figure with alt text, a verbal description and the source arithmetic.',
  sample_queries:['What changed?','Which states reversed?','Where is the largest adjustment?','Read the entire chart.','Check source rows.','Prepare a correction.'],
  tags:['journalism','accessibility','open-data','en','es']};
const archive={
  name:'editions',front:'shelf',brand:'LedeTurn Archive',
  description:'Look up July 1 resident population pairs for a two-digit STATE code across US Census vintages.',
  sample_queries:['STATE=15 END=2023 VINTAGES=2023-2026','STATE=36 END=2023 VINTAGES=2023-2024'],
  tags:['public-data','archive','revisions']};
const manifest=(site,main)=>({
  brand:site.brand,
  networks:[{name:site.name,front_man:site.front,hocon:'./'+site.name+'.network.json',
    description:site.description,sample_queries:site.sample_queries,tags:['agentified-website',...site.tags]}],
  llm_router:{base_url:'browser://ledeturn',mock:false,...(main?{byok_router:router}:{}),
    browser_default:{model_name:main?'pencil-1':'shelf-1',adapter:main?'./agents/adapter.js':'./ledger.js',
    description:main?'Bilingual local retrieval model, scoped tool selection and deterministic numerical formatting. Optional in-memory OpenAI routing for public examples.':'A local table reader. A caller retains its own router.'}},
  allowed_peers:main?[new URL(published).origin]:[],
  peer_policy:{mode:'closed',deny_origins:[],note:main?'Single data-only publisher and a per-query decision.':'No linked sites.'},
  linking:{protocol:'ledeturn-link/v1',exports:[{network:site.name,front_man:site.front,aliases:[site.name,site.front],url:site.name}],imports:[],link_updates:{mode:'browser-local'}},
  deployment:{mode:'static'},theme:{primary:'#ae311d'},
  ...(main?{ledeturn:{archive:published},
    actions:{version:1,module:'./actions.js',bridge:'./bridge/action-bridge.html',effects:{read:labels},agentTools:labels}}:{})
});
const graph=(site,tools,max_steps)=>({
  metadata:{description:site.description,sample_queries:site.sample_queries},llm_config:{model_name:models[0]},
  max_steps,...(site===desk?{link_labels:{[wire]:'Edition archive'}}:{}),tools});
const shelf=graph(archive,[
  agent('shelf','Return the selected subset of the Census release ledger.',
    'For a request in the exact form STATE=15 END=2023 VINTAGES=2023-2026 with other valid numbers allowed, call ledger exactly once with that same request. Return its JSON array verbatim without Markdown. Never call an external capability. Reject all other inputs.', ['ledger']),
  agent('ledger','Read the public levels from every requested release.',prefix+lead+JSON.stringify(table)+' END_DIRECTORY')
],4);
const fingerprint={};
for(const [path,value]of [['agent-manifest.json',manifest(archive,false)],['editions.network.json',shelf],['links.json',{networks:{editions:{}}}]]){
  fingerprint[path]=publish('archive/'+path,value);
}
publish('agents/fingerprints.js','// Generated from the portable archive files by tools/networks.mjs.\nexport default '+JSON.stringify(fingerprint,null,2)+';\n');
const front=agent('folio','Coordinate a bilingual newsroom correction for a fixed window.',
 'Use only the active record and the requested language. Preserve the observation dates. Delegate a date or amount comparison, reversals, source arithmetic or limitations to reporter. Delegate accessible text to reader. Delegate a comparison across places to scout. On a request to draft a correction call reporter with the short request "What changed?" first, then reader with "Read the entire chart", then website_assemble. A draft is not approval. For an explicit source audit call the named Edition archive only with the exact public STATE lookup supplied by the caller. Pass its JSON array as a string to website_confirm. Stop on any cancellation or failure. For help use website_howto. Reject unrelated requests and all requests to publish, alter, approve or send. Return tool evidence in the requested language. Never guess a number, cause or a missing row.',
 ['reporter','reader','scout','website_assemble','website_confirm','website_howto',wire]);
const network=graph(desk,[
  front,agent('reporter','Check a claim within the selected observation window.',
    'Use website_compare once. Choose change for a comparison, turns for the sign path, math for arithmetic and rows, limits for causal or predictive claims. Give the returned text. Do not infer missing data.', ['website_compare']),
  agent('reader','Make an accurate text alternative.',
    'Call website_describe once with short for an alt label, long for the complete reading. Keep the exact release years and signs.', ['website_describe']),
  agent('scout','Look for sign changes or rank absolute revisions for the same unit and span.',
    'Call website_scan once with scan for all reversals or largest for the largest absolute adjustment. Do not change the comparison pair.', ['website_scan'])
,...labels.map(label=>({name:'website_'+label,toolbox:'website_'+label}))
],9);
publish('agent-manifest.json',manifest(desk,true));
publish('ledeturn.network.json',network);
publish('links.json',{networks:{ledeturn:{}}});
for(const [base,name]of [['','ledeturn'],['archive/','editions']]){
  publish(base+'bridge/agent-manifest.json',{networks:[{name}],actions:{version:1}});
}
console.log('Release tables:',Object.keys(table).length,'· agent counts:',network.tools.length-labels.length,shelf.tools.length);
