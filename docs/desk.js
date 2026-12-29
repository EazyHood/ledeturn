import {census,select,ref,address,lang,pick,ensure}from './press/series.js';
import {caption,note,alt,place,sign,tag,when}from './press/copy.js';
import {esc}from './press/figure.js';
import {readCSV,readLocal,example}from './press/import.js';
import {article,jsonText,filename,reopen}from './press/packet.js';
import {inspect,failed as failedFile,overview,samples,maxFiles}from './press/watch.js';
import {page,side,proof,titled,jump}from './layout.js';
import {files,batch,draft,queue,settings,guide,consent}from './panels.js';
import {plain}from './agents/language.js';
import {icon}from './press/icons.js';
import {router,models}from './agents/config.js';
import {explain}from './warnings.js';
import {pastedDesk,practiceLead}from './paste-panel.js';
let clipping=null;

const $=id=>document.getElementById(id);
const el=selector=>document.querySelector(selector);
const panel=$('panel');
const url=new URL(location.href);
const initial=url.searchParams.get('lang')||navigator.language.slice(0,2);
const state={
  l:lang(initial),theme:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light',
  book:null,current:null,view:'proof',tab:'plot',verified:false,provider:null,
  approved:false,reviewed:null,batch:null
};
let original,session,choice=null,noticeTimer,restore='',lastTrace=[];
const t=(en,es)=>pick(state.l,en,es);
function speak(msg){
  $('spoken').textContent='';
  requestAnimationFrame(()=>{$('spoken').textContent=msg});
}
function toast(message){
  speak(message);$('toast').textContent=message;$('toast').classList.add('up');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').classList.remove('up'),3200);
}
function show(html,kind,focus){
  if(!panel.open)restore=kind==='paste'?'check-copy':document.activeElement?.id||'';
  panel.dataset.kind=kind;panel.innerHTML=html;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  $(focus||'panel-title')?.focus({preventScroll:true});
}
function close(returnFocus=true,discard=false){
  if(!panel.open)return;
  if(clipping&&!discard&&returnFocus)return clipping.requestClose();
  clipping=null;
  if(choice)answer(false);
  panel.close();panel.replaceChildren();
  if(returnFocus)$(restore)?.focus({preventScroll:true});
  restore='';
}
function panelText(text){
  if(!panel.open)return toast(text);
  $('panel-message').textContent=text;
}
function answer(value){
  const cb=choice;choice=null;
  if(cb)cb(value===true);
}
panel.addEventListener('cancel',event=>{event.preventDefault();close()});
panel.addEventListener('click',e=>{if(e.target===panel){
  const b=panel.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
}});
function flipTheme(){
  state.theme=state.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=state.theme;
  const light=state.theme==='light';
  $('theme').outerHTML=titled('theme',light?t('Dark theme','Modo oscuro'):t('Light theme','Modo claro'),light?'darker':'lighter');
  $('theme').focus({preventScroll:true});
}
function render(focus){
  document.documentElement.lang=state.l;
  document.documentElement.dataset.theme=state.theme;
  document.title=(state.book.origin==='census'?place(state.current.series,state.l):
    t('Private CSV','CSV privado'))+' · LedeTurn';
  el('.skip').textContent=t('Skip to the caption','Ir al pie del gráfico');
  const exercise=url.searchParams.get('check')==='copy'?practiceLead(state.current,state.l):'';
  $('desk').innerHTML=page(state,exercise);
  if(state.approved)markApproved();
  if(focus)$(focus)?.focus({preventScroll:true});
}
function markApproved(){
  $('prepare').innerHTML=t('Save approved copy','Guardar copia aprobada')+icon('save',20);
}
function reset(book,selected,focus){
  stop(false);
  if(panel.open)close(false);
  if(book!==state.book)state.batch=null;
  state.book=book;state.current=selected;
  state.approved=false;state.reviewed=null;state.verified=false;lastTrace=[];
  if(book.origin==='desk')state.provider=null;
  render(focus);
  speak(caption(selected,selected.now,state.l));
}
function reveal(name){
  const node=$(name);
  if(!node)return;
  node.focus({preventScroll:true});
  const rect=node.getBoundingClientRect();
  if(rect.bottom>innerHeight-25||rect.top<20)node.scrollIntoView({block:'start'});
}
function go(addressText){
  const [key,first,last]=addressText.split('/');
  const next=select(state.book,key,+first,+last);
  if(address(next)!==address(state.current))reset(state.book,next,'copy');
  else close(false);
  reveal('copy');
}
function selectField(id,value){
  const {book,current:c}=state;
  let next,adjusted=false;
  if(id==='place'||id==='period'){
    const s=book.series.find(t=>t.key===value);
    ensure(s,'series');
    const has=y=>s.rows.some(r=>r.year===y);
    if(has(c.first)&&has(c.last))next=select(book,value,c.first,c.last);
    else{next=select(book,value);adjusted=true}
  }else next=select(book,c.series.key,id==='first'?+value:c.first,id==='last'?+value:c.last);
  reset(book,next,id);
  if(adjusted)toast(t('Using available editions ','Se usaron las ediciones disponibles ')+next.first+' – '+next.last);
}
function setLanguage(next){
  if(next===state.l)return;
  state.l=next;url.searchParams.set('lang',next);
  replaceURL();
}
function hidePair(){
  url.searchParams.delete('check');
  replaceURL();
  $('practice')?.remove();
  reveal('place');
}
function replaceURL(){
  try{history.replaceState(null,'',url)}catch{}
}
function currentLanguage(){
  setLanguage(state.l==='es'?'en':'es');
  reset(state.book,state.current,'lang');
}
function warn(code,row){
  return explain(code,state.l)+(row?t(' Line ',' Línea ')+row+'.':'');
}
function notice(message,action='',label=''){
  $('notice').innerHTML=`<div class="notice-line"><span>${esc(message)}</span>
    ${action?jump(action,esc(label)):''}${titled('hide-note',t('Dismiss','Ocultar'),'close')}</div>`;
  $('notice').hidden=false;speak(message);
}
function saveAs(content,file,type){
  const blob=content instanceof Blob?content:new Blob([content],{type:type+';charset=utf-8'});
  const link=document.createElement('a'),local=URL.createObjectURL(blob);
  link.href=local;link.download=file;
  panel.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(local),30000);
  panelText(t('Download requested. ','Descarga solicitada. ')+file);
}
async function copyText(kind){
  const {current:c,l}=state;
  if(state.reviewed!==address(c)+'/'+l||!state.approved)return;
  const str=kind==='note'?note(c,l):kind==='alt'?alt(c,l):caption(c,c.now,l);
  try{await navigator.clipboard.writeText(str);panelText(t('Copied.','Copiado.'))}
  catch{
    if(!panel.open)return;
    const box=document.createElement('textarea');
    const name=t('Select and copy this text.','Selecciona y copia el texto.');
    panelText(name);
    box.value=str;box.setAttribute('aria-label',name);box.readOnly=true;
    $('panel-message').append(box);box.focus();box.select();
  }
}
async function openFile(field){
  const file=field.files?.[0];
  if(!file)return;
  const csv=/\.csv$/i.test(file.name);
  field.disabled=true;
  try{
    const text=await readLocal(file);
    if(!field.isConnected||!panel.open)return;
    let message;
    if(csv){
      const book=readCSV(text);
      reset(book,select(book,book.series[0].key),'place');
      state.provider=null;
      message=t('Loaded locally. Series available','Lectura local. Series disponibles')+' · '+book.series.length;
      notice(message);
    }else{
      ensure(/\.(?:json|html)$/i.test(file.name),'packet');
      const record=reopen(text,state.book);
      setLanguage(record.language);state.provider=null;
      reset(state.book,record.casefile,'copy');
      const base=t('The saved figure matches these data.','La ficha coincide con estos datos.');
      if(record.latest){
        const name=t('Compare with ','Comparar con ')+record.latest;
        notice(base+' '+t('There is a later edition.','Hay una edición posterior.'),'more-recent',name);
      }else notice(base);
    }
    window.scrollTo({top:0});
  }catch(error){
    if(field.isConnected)panelText(warn(error.message,error.row));
  }finally{field.value='';field.disabled=false}
}
function openBatch(resume=false){
  show(batch(state),'watch');
  const anchor=state.batch?.anchor;
  if(resume&&anchor){
    const link=panel.querySelector('[data-watch="'+anchor.watch+'"][data-version="'+anchor.version+'"]');
    if(link){link.focus();link.scrollIntoView({block:'center'})}
  }
}
function setBatch(items,sample=false){
  state.batch={items,sample};
  openBatch();
  const {count,review}=overview(items.map(x=>x.check));
  speak(t('For review','Para revisar')+' · '+review+' / '+count);
}
function examples(){
  if(state.book.origin!=='census')return;
  const items=samples(state.book,state.l).map((src,index)=>({
    file:t('Example','Ejemplo')+' '+(index+1),check:inspect(src,state.book)
  }));
  setBatch(items,true);
}
async function checkMany(field){
  const records=Array.from(field.files||[]);
  if(!records.length)return;
  if(records.length>maxFiles){
    field.value='';
    return panelText(t('Choose up to 50 files.','Selecciona hasta 50 archivos.'));
  }
  const book=state.book,items=[];
  field.disabled=true;
  try{
    for(const source of records){
      let check=failedFile();
      try{
        ensure(/\.(?:json|html)$/i.test(source.name),'packet');
        check=inspect(await readLocal(source),book);
      }catch{/* A bad file must not stop the rest of the review. */}
      if(!field.isConnected||state.book!==book||!panel.open)return;
      // Show only the basename. Hide control characters in file labels.
      const file=source.name.replace(/[\p{C}]/gu,'�').slice(0,230);
      items.push({file,check});
    }
    setBatch(items);
  }finally{field.value='';field.disabled=false}
}
function followCheck(button){
  const {watch,version}=button.dataset;
  if(panel.dataset.kind!=='watch'||!['saved','since'].includes(version))return;
  const check=state.batch?.items[+watch]?.check;
  const entry=check?.match&&check[version];
  if(!entry)return;
  state.batch.anchor={watch,version};
  const next=select(state.book,entry.key,entry.first,entry.last);
  setLanguage(check.language);
  state.provider=null;
  reset(state.book,next,'copy');
  notice(version==='since'?t('From the last saved edition to the latest available.','Desde la última edición guardada hasta la más reciente disponible.'):
    t('Showing the saved edition pair.','Se muestra el par de ediciones guardado.'),'back-checks',t('Back to list','Volver a la lista'));
  reveal('copy');
}
function filter(){
  const text=plain($('findcase').value),only=$('onlyturn').checked;
  let n=0;
  for(const li of panel.querySelectorAll('.case-list li')){
    li.hidden=only&&li.dataset.risk!=='turn'||!plain(li.dataset.place).includes(text);
    if(!li.hidden)n++;
  }
  $('search-result').textContent=t('Results','Resultados')+' · '+n;
}
function changeProvider(remove=false){
  if(!remove){
    const key=$('credential').value.trim(),model=$('model').value;
    if(!/^[\x21-\x7e]{12,1024}$/.test(key)||!models.includes(model)||$('router').value!==router||state.book.origin!=='census'){
      panelText(warn('key'));return;
    }
    state.provider={base:router,model,key};
  }else state.provider=null;
  close(false);stop(false);render('status');
  toast(remove?t('Key cleared. Back to the local model.','Clave eliminada. Vuelves al modelo local.'):
    t('Provider selected for subsequent public queries.','Proveedor elegido para las próximas consultas públicas.'));
}
function displayTrace(trace){
  if(!trace.length)return '';
  const names={agent:t('Agent','Agente'),tool:t('Tool','Herramienta'),model:t('Model','Modelo'),
    intent:t('Task','Tarea'),vote:t('Permission','Permiso'),read:t('Read','Lectura')};
  return `<details class="trace"><summary>${t('How the desk answered','Cómo respondió la mesa')} · ${trace.length}</summary><ol>
    ${trace.map(v=>`<li>${esc(names[v.kind]||'')} · ${esc(v.label)}</li>`).join('')}</ol></details>`;
}
function feedback(content,focus=true){
  const area=$('feedback');
  area.innerHTML=content;area.hidden=false;
  if(focus)reveal('feedback');
}
function resultBox(x){
  const c=state.current;
  const links=x.links.filter(v=>address(c)!==[v.reference.key,v.reference.first,v.reference.last].join('/')||['scan','largest'].includes(x.topic));
  const buttons=links.length?`<div class="links">${links.slice(0,12).map(link=>{
    const a=link.reference;
    const detail=x.topic==='largest'?sign(link.change,x.language):'';
    return `<button type="button" data-ref="${esc([a.key,a.first,a.last].join('/'))}">${esc(link.label)} ${detail}${icon('next',14)}</button>`;
  }).join('')}${links.length>12?jump('browse-all',t('All cases','Todos los casos')):''}</div>`:'';
  const block=x.remark?`<details><summary>${t('External model comment · unverified','Comentario del modelo externo · sin verificar')}</summary><p>${esc(x.remark)}</p></details>`:'';
  const note=x.topic==='largest'?`<p class="quiet">${t('The figures here are revisions to net change.','Las cifras de esta lista indican ajustes de la variación neta.')}</p>`:'';
  const actions=x.topic==='prepare'?jump('reopen-draft',t('Review the caption','Revisar el pie')):
    x.topic==='proof'&&x.reference.key===c.series.key?jump('view-source',t('Open the source lines','Ver las filas de origen')):'';
  feedback(`<div class="kv"><h3 lang="${x.language}">${esc(x.heading)}</h3>${titled('dismiss',t('Close answer','Cerrar respuesta'),'close')}</div>
    <p lang="${x.language}">${esc(x.message)}</p>${block}${note}${buttons}${actions}${displayTrace(lastTrace)}`,x.topic!=='prepare');
  speak(x.heading+' · '+x.message);
}
function finish(){
  if(!session)return;
  clearTimeout(session.timer);session.worker.terminate();session=null;
  choice=null;
  if(panel.open&&panel.dataset.kind==='permission')close(false);
  $('request').removeAttribute('aria-busy');$('question').readOnly=false;
  for(const b of document.querySelectorAll('[data-ask],.submit,#proof,#review-pair,#hide-pair'))b.disabled=false;
  $('prepare').disabled=!state.current.ready;
  $('check-copy').disabled=!state.current.ready;
}
function failed(code){
  finish();
  const msg=warn(code);
  feedback(`<div class="kv"><h3>${t('Desk message','Aviso de la mesa')}</h3>${titled('dismiss',t('Close','Cerrar'),'close')}</div><p>${esc(msg)}</p>${displayTrace(lastTrace)}`);
  speak(msg);
}
function stop(notify=true){
  if(!session)return;
  if(notify)failed('cancel');else{finish();$('feedback').hidden=true}
}
function arm(who,ms=31000){
  clearTimeout(who.timer);
  who.timer=setTimeout(()=>{if(who===session)failed('timeout')},ms);
}
function checkCopy(example=false){
  if(!state.current.ready||session||panel.open)return;
  start(t('Prepare a correction','Prepara una corrección'),true,example?'example':'paste');
}
function start(message,explicit=false,copyMode=''){
  if(session||panel.open)return;
  const question=message.trim();
  if(!question){$('question').focus();toast(t('Enter a question first.','Escribe tu pregunta.'));return}
  const {book,l,current:c}=state;
  // Only the public question and selected source enter the worker. The
  // pasted-copy workflow never uses the configured third-party provider.
  const provider=copyMode?null:state.provider;
  const job={question,language:l,book,selection:ref(c),explicit,provider:book.origin==='census'?provider:null};
  lastTrace=[];
  let worker;
  try{worker=new Worker(new URL('./agents/turn.js',import.meta.url),{type:'module'})}
  catch{return failed('unavailable')}
  const turn={worker,timer:0};
  session=turn;
  const duration=provider?59000:27500;
  arm(turn,duration);
  $('request').setAttribute('aria-busy','true');
  $('question').readOnly=true;
  for(const b of document.querySelectorAll('[data-ask],.submit,#proof,#prepare,#check-copy,#review-pair,#hide-pair'))b.disabled=true;
  const pending=t('Reading the selected editions…','Leyendo las ediciones seleccionadas…');
  feedback(`<div class="pending"><span>${icon('layers',21)} ${pending}</span>${jump('cancel-turn',t('Cancel','Cancelar'))}</div>`,false);speak(pending);
  worker.onmessage=event=>{
    if(turn!==session)return;
    const x=event.data;
    if(x.type==='trace'){if(lastTrace.length<80)lastTrace.push({kind:x.kind,label:x.label});return}
    if(x.type==='ask'){
      if(panel.open||choice||book.origin!=='census')return failed('permission');
      arm(turn,90000);
      choice=value=>{
        if(turn!==session)return;
        arm(turn,duration);worker.postMessage({type:'allow',value});
      };
      show(consent(state,x.prompt),'permission','decline');
      return;
    }
    if(x.type==='ready'){
      const a=x.result;
      finish();
      if(a.topic==='proof'&&a.reference.key===c.series.key&&a.rows.length===c.rows.length){
        state.verified=true;
        $('proof').innerHTML=icon('check')+t('Rows checked','Filas cotejadas');
      }
      resultBox(a);
      if(a.topic==='prepare'&&a.evidence&&c.ready&&a.reference.key===c.series.key){
        state.reviewed=address(c)+'/'+l;
        if(copyMode){
          if(a.reference.first!==c.first||a.reference.last!==c.last||a.language!==l||
             !a.evidence.change||!a.evidence.description)return failed('receipt');
          clipping=pastedDesk({c,l,example:copyMode==='example',receipts:a.evidence,
            show,finish:()=>close(true,true),saveAs});
          if(copyMode==='example'&&$('review-pair'))restore='review-pair';
        }else show(draft(state,state.approved),'draft');
      }
    }else if(x.type==='failed')failed(x.code);
  };
  worker.onerror=()=>{if(session===turn)failed('unavailable')};
  worker.onmessageerror=()=>{if(session===turn)failed('unavailable')};
  worker.postMessage({type:'start',job});
}
function tab(which,focus=true){
  state.tab=which;
  $('side').outerHTML=side(state);
  const button=el('[data-tab="'+which+'"]');
  if(focus)button.focus({preventScroll:true});
  speak(button.textContent+' · '+place(state.current.series,state.l));
}
function mode(which){
  state.view=which;
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===which));
  $('proof-face').outerHTML=proof(state);
  speak(el('#copy .sr').textContent);
}
function onClick(event){
  const b=event.target.closest('button');
  if(!b||b.disabled)return;
  const id=b.id,{l,current:c}=state;
  if(id.startsWith('pc-')&&clipping)return clipping.onClick(id);
  if(b.dataset.mode)return mode(b.dataset.mode);
  if(b.dataset.tab)return tab(b.dataset.tab);
  if(b.hasAttribute('data-watch'))return followCheck(b);
  if(b.dataset.ref)return go(b.dataset.ref);
  if(b.dataset.ask){
    const fixed={
      scan:t('Scan all places','Revisa todos los lugares'),largest:t('Largest revision','Mayor revisión'),
      limits:t('Why did it change?','¿Por qué cambió?'),short:t('Write alt text','Escribe texto alternativo')};
    return start(fixed[b.dataset.ask],true);
  }
  switch(id){
    case 'back-checks':case 'review-batch':stop(false);return openBatch(id==='back-checks');
    case 'clear-batch':state.batch=null;return openBatch();
    case 'example-batch':return examples();
    case 'back-files':case 'open':stop(false);return show(files(state),'files');
    case 'guide':stop(false);return show(guide(state),'guide');
    case 'inbox':case 'browse-all':stop(false);return show(queue(state),'cases','findcase');
    case 'lang':return currentLanguage();
    case 'theme':return flipTheme();
    case 'status':case 'network':stop(false);return show(settings(state),'network');
    case 'forget':return changeProvider(true);
    case 'close':case 'back-desk':return close();
    case 'dismiss':$('feedback').hidden=true;$('question').focus();return;
    case 'hide-note':$('notice').hidden=true;$('place').focus();return;
    case 'sample-csv':return saveAs(example,'ledeturn-piers.csv','text/csv');
    case 'reset-data':return reset(original,select(original,'15-2023'),'place');
    case 'more-recent':return selectField('last',c.series.rows.at(-1).year);
    case 'review-pair':return checkCopy(true);
    case 'hide-pair':return hidePair();
    case 'check-copy':return checkCopy();
    case 'proof':return start(t('Check source rows','Comprueba las filas originales'),true);
    case 'cancel-turn':return stop();
    case 'once':case 'decline':answer(id==='once');return close(false);
    case 'view-source':tab('source',false);return el('[data-tab="source"]').focus();
    case 'reopen-draft':case 'prepare':
      if(state.reviewed===address(c)+'/'+l)return show(draft(state,state.approved),'draft');
      return start(t('Prepare a correction','Prepara una corrección'),true);
    case 'accept':
      if(panel.dataset.kind!=='draft'||!c.ready||state.reviewed!==address(c)+'/'+l)return;
      state.approved=true;markApproved();show(draft(state,true),'draft','html');$('html').scrollIntoView({block:'nearest'});return;
    case 'html':case 'json':
      if(state.reviewed!==address(c)+'/'+l||!state.approved)return;
      return saveAs(id==='html'?article(c,l):jsonText(c,l),filename(c,l)+'.'+id,id==='html'?'text/html':'application/json');
    case 'copy-caption':case 'copy-alt':case 'copy-note':return copyText(id.slice(5));
  }
}
document.addEventListener('click',onClick);
document.addEventListener('input',e=>{
  if(clipping&&panel.contains(e.target))clipping.update(e.target);
  if(['findcase','onlyturn'].includes(e.target.id))filter();
});
document.addEventListener('change',event=>{
  const f=event.target;
  if(f.id==='check-files')return checkMany(f);
  if(f.id==='local-file')return openFile(f);
  if(['place','period','first','last'].includes(f.id))selectField(f.id,f.value);
});
document.addEventListener('submit',event=>{
  event.preventDefault();
  if(event.target.id==='provider-choice'&&panel.open&&panel.dataset.kind==='network')return changeProvider(false);
  if(event.target.id==='request')start($('question').value);
});
document.addEventListener('keydown',e=>{
  if(panel.open||e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape')return stop();
  if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){
    e.preventDefault();$('question').focus();$('question').select();
  }
});
addEventListener('pagehide',()=>{
  stop(false);if(panel.open)close(false);
  state.provider=null;state.batch=null;state.approved=false;state.reviewed=null;state.verified=false;
  lastTrace=[];clearTimeout(noticeTimer);
  $('toast').textContent='';$('spoken').textContent='';$('toast').classList.remove('up');
  if(original){
    state.book=original;state.current=select(original,'15-2023');
    $('desk').replaceChildren();
  }
});
addEventListener('pageshow',e=>{if(e.persisted&&state.current)render()});
async function launch(){
  try{
    const data=await fetch(new URL('./records/index.json',import.meta.url),{credentials:'omit',redirect:'error'});
    ensure(data.ok,'source');
    original=census(await data.json());
    state.book=original;state.current=select(original,'15-2023');
    render();
  }catch{
    $('desk').innerHTML=`<h1 class="opening">LedeTurn</h1><p>${warn('source')}</p>`;
  }
}
launch();
