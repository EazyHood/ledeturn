import {census,pick,lang,select,ensure}from '../press/series.js';
import {when,place}from '../press/copy.js';
import {esc,sources,table,credit}from '../press/figure.js';
import {agenda}from './ledger.js';
import {verify}from '../agents/verify.js';
const $=id=>document.getElementById(id);
const url=new URL(location.href);
let l=lang(url.searchParams.get('lang')||navigator.language.slice(0,2));
let db,key='15-2023',turn=null;
const t=(a,b)=>pick(l,a,b);
function stop(){
  if(turn){clearTimeout(turn.timer);turn.worker.terminate();turn=null}
}
function show(){
  stop();$('load').disabled=false;$('answer').replaceChildren();
  $('status-line').textContent='';
  const c=select(db,key),code=c.series.code,end=c.series.end;
  const s=place(c.series,l);
  $('back').textContent=t('Desk','Mesa');$('back').href='../?lang='+l;
  $('title').textContent=t('Edition archive','Archivo de ediciones');
  $('about').textContent=t('Ask the archive agents for the original levels and line numbers. Each edition uses the same pair of observation dates. The responses are checked against the saved public tables.','Consulta los niveles originales y los números de fila con los agentes del archivo. Todas las ediciones usan el mismo par de fechas. Se contrasta la respuesta con las tablas públicas guardadas.');
  $('lang').textContent=t('ES','EN');$('lang').setAttribute('aria-label',t('Español','English'));
  document.documentElement.lang=l;document.title='LedeTurn · '+$('title').textContent;
  $('where').textContent=t('Place','Lugar');$('dates').textContent=t('Observation window','Período observado');
  $('load').textContent=t('Look up source levels','Consultar cifras originales');
  $('place').replaceChildren(...db.series.filter(x=>x.end===end).sort((a,b)=>place(a,l).localeCompare(place(b,l),l))
    .map(x=>new Option(place(x,l),x.key,false,x.key===key)));
  $('period').replaceChildren(...db.series.filter(x=>x.code===code).map(x=>new Option(when({series:x},l),x.key,false,x.key===key)));
  $('query').textContent=agenda(c);
}
const fail=()=>{stop();$('load').disabled=false;$('status-line').textContent=t('Could not reproduce the levels. Check the data files.','No se pudieron comprobar las cifras. Revisa los archivos de datos.')};
function submit(e){
  e.preventDefault();if(turn||!db)return;
  const c=select(db,key);
  $('load').disabled=true;$('answer').replaceChildren();
  $('status-line').textContent=t('Reading the ledger…','Consultando el archivo…');
  try{
    const worker=new Worker(new URL('./local.js',import.meta.url),{type:'module'});
    const active={worker,timer:setTimeout(fail,15000)};turn=active;
    worker.onerror=()=>{if(active===turn)fail()};
    worker.onmessage=async ({data})=>{
      if(active!==turn)return;
      worker.terminate();
      try{
        ensure(data.rows&&!data.error,'archive');
        const checked=await verify(c,data.rows,async file=>{
          const res=await fetch(new URL('../records/'+file,import.meta.url),{credentials:'omit',redirect:'error'});
          ensure(res.ok,'read');return res.arrayBuffer();
        });
        if(active!==turn)return;
        $('answer').innerHTML=table(c,l)+'<p>'+esc(credit(c,l))+'</p>'+sources(c,l)+
          '<details><summary>'+t('Agent reply','Respuesta del agente')+'</summary><pre>'+esc(JSON.stringify(data.rows,null,2))+'</pre></details>';
        $('status-line').textContent=place(c.series,l)+' · '+checked.length+t(' editions checked.',' ediciones comprobadas.');
        stop();$('load').disabled=false;
      }catch{if(active===turn)fail()}
    };
    worker.postMessage({query:agenda(c)});
  }catch{fail()}
}
$('lookup').onsubmit=submit;
$('lang').onclick=()=>{l=l==='en'?'es':'en';if(db)show()};
for(const id of ['place','period'])$(id).onchange=()=>{key=$(id).value;show()};
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted&&db)show()});
fetch('../records/index.json',{credentials:'omit',redirect:'error'}).then(r=>r.json()).then(data=>{db=census(data);show()}).catch(fail);
