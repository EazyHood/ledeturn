// Edition Watch runs in a single self-contained page. The build inserts
// the five validated vintages as "inventory". No user file is bundled.
import {census,pick}from '../docs/press/series.js';
import {readLocal,readCSV}from '../docs/press/import.js';
import {esc}from '../docs/press/figure.js';
import {place,when,sign,unit}from '../docs/press/copy.js';
import {samples,overview,maxFiles}from '../docs/press/watch.js';
import {beforeAfter,proof,direction,action,calcs,decision,decide,choiceOK,choices,summaryText,head,toSheet}from '../docs/press/revision.js';
import {icon,mark}from '../docs/press/icons.js';
import {explain}from '../docs/warnings.js';

const root=document.getElementById('watch');
const win=document.getElementById('window');
const $=id=>document.getElementById(id);
const q=new URL(location.href).searchParams.get('lang');
const state={l:(q==='es'||q!=='en'&&navigator.language.startsWith('es'))?'es':'en',
  rows:[],pos:0,show:'current',sample:true,local:false,dirty:false};
const t=(en,es)=>pick(state.l,en,es);
const savedBook=census(inventory);
let busy=false,epoch=0,back='';
const announce=v=>{$('live').textContent=v};
const two=i=>String(i+1).padStart(2,'0');
const wordings=()=>[
  ['current',t('Caption','Pie de gráfico')],
  ['short',t('Short alternative','Texto alternativo')],
  ['description',t('Long description','Descripción larga')]
];
let unsaved=false;
function leave(event){
  event.preventDefault();
  event.returnValue=true;
}
function protect(flag){
  if(flag===unsaved)return;
  unsaved=flag;
  if(unsaved)addEventListener('beforeunload',leave);
  else removeEventListener('beforeunload',leave);
}
function practice(){
  protect(false);
  state.rows=samples(savedBook,state.l).map(f=>proof(f,savedBook));
  state.sample=true;state.local=false;state.dirty=false;state.pos=0;state.show='current';
}
function itemName(i,r){
  return (state.sample?t('Example ','Ejemplo '):t('File ','Archivo '))+two(i)+(r.check.match?' · '+r.check.language.toUpperCase():'');
}
function queue(){
  const n=overview(state.rows.map(r=>r.check));
  const label=t('Flagged for review','Para revisar');
  const count=state.rows.filter(r=>r.choice==='pending').length;
  const kind=state.sample?t('Practice files','Ejemplos'):state.local?t('Your CSV','Tu CSV'):t('Census files','Archivos del censo');
  return `<aside aria-labelledby="queue">
    <div class="group"><h2 id="queue">${kind}</h2><strong>${n.review}/${n.count}</strong></div>
    <p class="flag-count"><span>${label} · ${n.review}</span><span>${t('Awaiting your decision','Sin decisión')} · ${count}</span></p>
    <ol class="queue">${state.rows.map((r,i)=>{
      const x=r.check;
      const name=x.match?place(r.old.series,state.l)+' · '+x.saved.last:t('Unverified','Sin verificar');
      const sub=r.choice==='pending'?direction(r,state.l):decision(r.choice,state.l);
      return `<li><button data-item="${i}" id="row-${i}" ${i===state.pos?'aria-current="true"':''}>
        <span class="number">${two(i)}</span><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>
        ${r.choice!=='pending'?icon('check',17):x.review?'<span aria-hidden="true" class="dot"></span>':''}</button></li>`;
    }).join('')}</ol>
    <p class="quiet">${t('Files stay on this device. The list follows the input order.','Los archivos se quedan en este dispositivo. La lista conserva el orden de entrada.')}</p>
    <button class="line" id="example">${icon('replay')}${t('Reset to examples','Volver a los ejemplos')}</button>
    </aside>`;
}
function wording(r){
  const x=r.check;
  if(!x.match)return `<p class="note">${t('No text was taken from this file. Try the original HTML or JSON and the same source.','No se tomó texto de este archivo. Prueba con el HTML o JSON original y la misma fuente.')}</p>`;
  const titles=wordings();
  const old=r.earlier.text[state.show],now=r.next?.text[state.show];
  const [a,b]=beforeAfter(old,now);
  const pair=(record,label,value,trailing)=>`<section class="proof ${trailing?'after':'before'}">
    <h3>${label} · ${record.last}</h3>
    <p lang="${x.language}" dir="auto">${value}</p></section>`;
  const empty=x.since?t('One endpoint is missing. Resolve it before revising the copy.','Falta un extremo de la comparación. Complétalo antes de revisar el texto.'):
    t('This is the latest available edition.','Esta es la última edición disponible.');
  return `<div class="switch" role="group" aria-label="${t('Compare wording','Comparar textos')}">
    ${titles.map(([value,title])=>`<button data-text="${value}" id="f-${value}" aria-pressed="${state.show===value}">${title}</button>`).join('')}
    </div>
    ${x.language===state.l?'':`<p class="quiet">${t('Text kept in its original language.','Se conserva el idioma original del texto.')}</p>`}
    <div class="columns ${state.show==='description'?'long':''}">
      ${pair(r.earlier,t('Saved','Guardado'),a,false)}
      ${r.next?pair(r.next,t('Proposed','Propuesto'),b,true):`<p class="no-change">${empty}</p>`}
    </div>`;
}
function report(r){
  const x=r.check;
  if(!x.match)return '';
  const current=x.since?x.since.last:x.saved.last;
  const rows=[...r.old.rows,...(r.after?r.after.rows.slice(1):[])];
  return `<details id="proof">
    <summary>${icon('rows')}${t('Check the numbers','Comprobar las cifras')}<span>${rows[0].year} → ${current}</span></summary>
    <div class="evidence">
    <p>${t('Each row uses the same dates.','Todas las filas usan las mismas fechas.')} ${esc(when(r.old,state.l))} · ${esc(unit(r.old,state.l))}</p>
    ${calcs(r,state.l)}
    <p lang="${x.language}">${esc(r.earlier.text.caution)}</p>
    </div></details>`;
}
function decisionPanel(r){
  return `<fieldset><legend>${t('Your editorial decision','Tu decisión editorial')}</legend>
    <div class="choices">${choices.map(id=>`<label><input type="radio" id="d-${id}" name="choice" value="${id}" ${r.choice===id?'checked':''} ${choiceOK(r,id)?'':'disabled'}><span>${decision(id,state.l)}</span></label>`).join('')}</div>
    <p class="quiet">${t('Decisions go into your handoff. The original files stay as they were.','Las decisiones se guardan en el informe. Los archivos originales quedan intactos.')}</p></fieldset>`;
}
function focus(id){
  const el=$(id);
  if(!el)return;
  el.focus({preventScroll:true});
  const b=el.getBoundingClientRect();
  if(b.top<0||b.bottom>innerHeight)el.scrollIntoView({block:'nearest',behavior:'instant'});
}

function render(id=''){
  document.documentElement.lang=state.l;
  document.title=t('Edition Watch · LedeTurn','Edition Watch · LedeTurn en español');
  const row=state.rows[state.pos],x=row.check;
  const mode=state.l==='en'?'es':'en';
  const h=x.match?place(row.old.series,state.l):t('Unverified file','Archivo sin verificar');
  const why=x.match?direction(row,state.l):t('Check the original','Comprueba el original');
  const nav=(key,i,label,disabled)=>`<button id="${key}" aria-label="${label}" title="${label}" data-item="${i}" ${disabled?'disabled':''}>${icon(key)}</button>`;
  const practiceLabel=state.sample?t('Practice','Práctica'):t('Your files','Tus archivos');
  const brief=t('Compare saved LedeTurn figures with later editions and pass corrections to an editor.','Compara tus gráficos de LedeTurn con versiones más recientes y comparte las correcciones.');
  const disclosure=t('Save the handoff before leaving, reloading or closing this tab. Your decisions are only held here.','Al salir, recargar o cerrar la pestaña se borran las decisiones. Guarda antes el informe.');
  const scroll=document.querySelector('.queue')?.scrollTop||0;
  const proofOpen=$('proof')?.open;
  root.innerHTML=`<a class="skip" href="#main">${t('Skip to review','Ir a la revisión')}</a>
    <header>
      <div class="mast">${mark}<span>LedeTurn</span></div>
      <span class="mode">${practiceLabel} · ${state.pos+1} / ${state.rows.length}</span>
      <button class="link" id="language" lang="${mode}">${t('Español','English')}</button>
    </header>
    <section class="top" aria-labelledby="watch-name">
      <div><h1 id="watch-name">Edition <i>Watch</i></h1><p>${brief}</p></div>
      <div class="top-buttons">
        <button id="open">${icon('folder')}${t('Open files','Abrir archivos')}</button>
        <button class="primary" id="save">${icon('save')}${t('Save handoff','Guardar informe')}</button>
      </div>
    </section>
    <div class="workspace">
      ${queue()}
      <main id="main" tabindex="-1" aria-labelledby="story">
        <div class="item-label">
          <span>${itemName(state.pos,row)}</span>
          <div class="step">
          ${nav('prev',state.pos-1,t('Previous file','Archivo anterior'),state.pos===0)}
          ${nav('next',state.pos+1,t('Next file','Archivo siguiente'),state.pos===state.rows.length-1)}
          </div>
        </div>
        ${row.file?`<p class="filename"><bdi>${esc(row.file)}</bdi></p>`:''}
        <h2 id="story" tabindex="-1">${esc(h)}<span class="${x.review?'warn':'fine'}">${esc(why)}</span></h2>
        ${x.match?`<p class="period">${esc(when(row.old,state.l))}</p><p class="numbers">${esc(summaryText(row,state.l))}</p>`:''}
        <p class="note">${esc(action(row,state.l))}</p>
        ${wording(row)}
        ${report(row)}
        ${decisionPanel(row)}
        <div class="endbar"><p class="quiet">${disclosure}</p>
         <button class="primary" id="save-bottom">${icon('save')}${t('Save handoff','Guardar informe')}</button></div>
      </main>
    </div>`;
  $('credit').textContent=t('LedeTurn 1.0 · Local review · Practice figures use U.S. Census Bureau population estimates, vintages 2022–2026. Matching cannot establish authorship or check a published page.','LedeTurn 1.0 · Revisión local · Los ejemplos usan estimaciones de población de la Oficina del Censo de EE. UU., ediciones 2022 a 2026. El cotejo no acredita autoría ni consulta una página publicada.');
  $('license').textContent=t('Licenses','Licencias');
  const strip=document.querySelector('.queue');
  strip.scrollTop=scroll;
  if($('proof')&&proofOpen&&id!=='story')$('proof').open=true;
  if(id==='story'){
    const b=$('row-'+state.pos),bounds=strip.getBoundingClientRect(),box=b.getBoundingClientRect();
    if(box.top<bounds.top||box.bottom>bounds.bottom)strip.scrollTop+=box.top-bounds.top;
  }
  focus(id);
}
function openWindow(title,inner,to){
  back=to;
  win.innerHTML=`<div class="dialog-inner">
    <div class="group"><h2 id="window-heading">${title}</h2><button id="cancel" aria-label="${t('Close','Cerrar')}">${icon('close')}</button></div>
    ${inner}
    <p id="error" role="alert" hidden></p>
  </div>`;
  if(!win.open)win.showModal();
}
function closeWindow(){
  if(busy)return;
  win.close();
  win.replaceChildren();
  focus(back);
}
function changed(){
  return state.dirty?`<p class="alert">${t('You have marked decisions in this list. Replacing the list discards your choices. Save a handoff first if you need a copy.','Ya marcaste decisiones en la lista. Otra lista las descartará. Si necesitas una copia, guarda primero un informe.')}</p>`:'';
}
function choose(){
  const input=t('Saved figures or records','Gráficos o fichas guardados');
  const source=t('Revised CSV, only for your own data','CSV revisado, solo para tus propios datos');
  openWindow(t('Open files','Abrir archivos'),`
    <p>${t('Choose LedeTurn originals made with this renderer. The list changes only after you select Check files.','Elige originales creados con esta versión de LedeTurn. La lista cambia cuando pulsas Comprobar archivos.')}</p>
    <label for="files">${input} · HTML / JSON</label>
    <input type="file" id="files" multiple accept=".html,.json" aria-describedby="f-hint">
    <small id="f-hint">${t('Up to 50 files, 256 KiB each. Choose one format per figure.','Hasta 50 archivos de 256 KiB. Elige una copia por gráfico en un solo formato.')}</small>
    <label for="data">${source}</label>
    <input type="file" id="data" accept=".csv" aria-describedby="d-hint">
    <small id="d-hint">${t('Blank uses Census snapshots. For a private series, keep the old CSV lines and append releases below. Use the same source for the whole list.','En blanco se usan los datos del censo. En tus series, conserva las líneas del CSV y agrega las nuevas debajo. Usa una misma fuente para toda la lista.')}</small>
    ${changed()}
    <div class="row"><button id="check" class="primary">${icon('scan')}${t('Check files','Comprobar archivos')}</button>
    <button class="link" id="dismiss">${t('Cancel','Cancelar')}</button></div>`,'open');
  focus('files');
}
function resetList(){
  const go=()=>{practice();render('story');announce(t('Practice list opened.','Ejemplos abiertos.'))};
  if(!state.dirty){go();return}
  openWindow(t('Replace this list?','¿Reemplazar la lista?'),changed()+`<div class="row">
    <button id="dismiss">${t('Cancel','Cancelar')}</button>
    <button id="discard">${t('Discard decisions','Descartar decisiones')}</button></div>`,'example');
  $('discard').onclick=()=>{closeWindow();go()};
  focus('dismiss');
}
function error(msg){
  if(!$('error'))return;
  $('error').hidden=false;
  $('error').textContent=msg;
}
function lock(value){
  busy=value;
  win.setAttribute('aria-busy',String(value));
  for(const el of win.querySelectorAll('input,button'))el.disabled=value;
}
async function check(){
  const files=[...$('files').files];
  if(!files.length||files.length>maxFiles){
    error(t('Choose between 1 and 50 files.','Elige entre 1 y 50 archivos.'));return;
  }
  const csv=$('data').files[0];
  const ticket=++epoch;
  lock(true);
  $('error').hidden=true;
  try{
    const source=csv?readCSV(await readLocal(csv)):savedBook;
    const rows=[];
    for(const f of files){
      if(epoch!==ticket)return;
      let text;
      try{text=await readLocal(f)}catch{text=''}
      const row=proof(text,source);
      row.file=f.name;
      rows.push(row);
    }
    if(epoch!==ticket)return;
    protect(false);
    state.rows=rows;state.pos=0;state.show='current';state.local=!!csv;state.sample=false;state.dirty=false;
    lock(false);closeWindow();render('story');
    const n=overview(rows.map(r=>r.check));
    announce(t('Files for review','Para revisar')+' · '+n.review+' / '+n.count);
  }catch(e){
    if(epoch!==ticket)return;
    error((e.row?t('Line ','Línea ')+e.row+' · ':'')+explain(e.message,state.l));
  }finally{
    if(epoch===ticket)lock(false);
  }
}

function handoff(from){
  const n=overview(state.rows.map(r=>r.check));
  const pending=state.rows.filter(r=>r.choice==='pending').length;
  openWindow(t('Save handoff','Guardar informe'),`<p>${t('All files','Total de archivos')} · ${n.count}<br>${t('Undecided','Sin decidir')} · ${pending}<br>${t('Unverified','Sin verificar')} · ${n.unverified}</p>
    <p>${t('The HTML includes your decisions, the verified figures, their wording and source rows. File names are omitted. Only share it with people who should see those data.','El HTML incluye tus decisiones, las cifras verificadas, sus textos y las filas de origen. Omite los nombres de archivo. Compártelo solo con quienes deban ver esos datos.')}</p>
    <p>${t('Read or print it offline. Keep your originals for future checks. This report is a record of the review. It cannot reopen as a figure.','Léelo o imprímelo sin conexión. Conserva los originales para otros cotejos. El informe registra esta revisión y no se puede reabrir como gráfico.')}</p>
    <div class="row"><button class="primary" id="download">${icon('save')}${t('Download HTML','Descargar HTML')}</button><button class="link" id="dismiss">${t('Cancel','Cancelar')}</button></div>`,from);
  focus('download');
}
function download(){
  try{
    const blob=new Blob([toSheet(state.rows,state.l,state.sample)],{type:'text/html;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='ledeturn-'+t('handoff','informe')+'-'+state.l+(state.sample?t('-practice','-practica'):'')+'.html';
    a.hidden=true;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4500);
    closeWindow();
    protect(false);
    announce(t('Download requested. Keep the file and your originals.','Descarga solicitada. Conserva el archivo y los originales.'));
  }catch{error(t('The download could not start. Use the print dialog to keep the current review.','No se pudo iniciar la descarga. Usa la opción de imprimir para conservar la revisión actual.'))}
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||busy||button.disabled)return;
  if(button.hasAttribute('data-item')){
    state.pos=Number(button.dataset.item);
    render('story');
    announce(itemName(state.pos,state.rows[state.pos])+' · '+head(state.rows[state.pos],state.l));
    return;
  }
  if(button.hasAttribute('data-text')){
    state.show=button.dataset.text;render(button.id);return;
  }
  switch(button.id){
    case 'cancel':case 'dismiss':return closeWindow();
    case 'open':return choose();
    case 'download':return download();
    case 'save':case 'save-bottom':return handoff(button.id);
    case 'check':return check();
    case 'example':return resetList();
    case 'language':{
      state.l=t('es','en');
      if(state.sample){
        const original=state.rows.map(r=>r.choice);
        state.rows=samples(savedBook,state.l).map((f,i)=>{
          const row=proof(f,savedBook);decide(row,original[i]);return row;
        });
      }
      render('language');
      return;
    }
  }
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.name==='choice'&&el.checked){
    const r=state.rows[state.pos];
    decide(r,el.value);
    state.dirty=state.rows.some(x=>x.choice!=='pending');
    protect(state.dirty);
    render(el.id);
    announce(decision(r.choice,state.l));
  }
});
win.addEventListener('cancel',e=>{e.preventDefault();closeWindow()});
addEventListener('pagehide',()=>{
  epoch++;lock(false);
  if(win.open)win.close();
  win.replaceChildren();
  practice();
  $('live').textContent='';
  root.replaceChildren();
});
addEventListener('pageshow',e=>{if(e.persisted)render()});
practice();render();
