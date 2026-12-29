import {pick,lang,address,ref,nearby}from './press/series.js';
import {place,num,sign,unit,caption,stripNote,difference,alt,reading,when,math,tag,limit,warning,fragment,headline}from './press/copy.js';
import {bars,sources,table,credit,esc}from './press/figure.js';
import {icon,mark}from './press/icons.js';
export const option=(value,label,selected)=>`<option value="${esc(value)}"${value===selected?' selected':''}>${esc(label)}</option>`;
export const titled=(id,text,key)=>`<button type="button" id="${id}" class="titled" aria-label="${esc(text)}" title="${esc(text)}">${icon(key,20)}</button>`;
const control=(id,title,options,visible=null)=>`<label class="control ${id}"><span class="control-name">${title}</span><span class="picker"><span class="picked" aria-hidden="true">${esc(visible)}</span>${icon('down',17)}<select id="${id}">${options}</select></span></label>`;
const mode=(id,name,active)=>`<button type="button" data-mode="${id}" aria-pressed="${active}" aria-controls="proof-face">${name}</button>`;
export const jump=(id,body)=>`<button class="under" type="button" id="${id}">${body}</button>`;
export function placeControls(s){
  const {current:c,l,book}=s,es=l==='es',a=c.first,b=c.last;
  const series=c.series,group=book.origin==='census';
  const neighbors=book.series.filter(t=>!group||t.end===series.end).sort((x,y)=>place(x,l).localeCompare(place(y,l),l));
  const label=t=>place(t,l)+(group?'':' · '+t.unit+' · '+t.start+' – '+t.end);
  const places=neighbors.map(t=>option(t.key,label(t),series.key)).join('');
  const interval=group?book.series.filter(t=>t.code===series.code).map(t=>option(t.key,when({series:t},l),series.key)).join(''):'';
  const opts=(condition,selected)=>series.rows.filter(condition).map(r=>option(r.year,r.year,selected)).join('');
  const count=group?51:neighbors.length;
  return `<div id="controls">
    ${control('place',es?'Lugar':'Place',places,place(series,l))}
    ${group?control('period',es?'Período observado':'Observation window',interval,when(c,l)):
      `<div class="control period"><span class="control-name">${es?'Período observado':'Observation window'}</span><b class="picker">${when(c,l)}</b></div>`}
    <div class="pair">
      ${control('first',es?'Edición base':'Original edition',opts(r=>r.year<b,a),a)}
      ${icon('right',19)}
      ${control('last',es?'Comparar con':'Compare with',opts(r=>r.year>a,b),b)}
    </div>
    <button class="browse" id="inbox" type="button">${icon('list',20)}<span>${es?'Ver los casos':'Browse cases'}</span></button>
  </div>`;
}
export function revisionFace(c,l,view){
  const old=fragment(c,c.old,l),next=fragment(c,c.now,l);
  const same=old.verb===next.verb&&old.count===next.count;
  const body=(f,verb,tail)=>[verb?f.verb:'',f.count,tail?f.tail:''].filter(Boolean).join(' ');
  const full=view==='old'?headline(c,c.old,l):headline(c,c.now,l);
  if(view!=='proof'||!c.ready||same){
    return esc(full)+'.';
  }
  const split=old.verb!==next.verb||!old.count||!next.count;
  const suffix=old.tail!==next.tail||!old.count||!next.count;
  const intro=next.intro+(c.origin==='desk'?' ·':'')+(split?'':' '+next.verb);
  return `${esc(intro)} <del>${esc(body(old,split,suffix))}</del> <ins>${esc(body(next,split,suffix))}</ins>${!suffix&&next.tail?' '+esc(next.tail):''}.`;
}
export function proof(s){
  const {current:c,l,view}=s,es=l==='es',old=view==='old';
  const label=old?caption(c,c.old,l):view==='proof'?caption(c,c.old,l)+' '+caption(c,c.now,l):caption(c,c.now,l);
  const text=revisionFace(c,l,view);
  const cap=text.replace(/<[^>]+>/g,'').length;
  return `<div id="proof-face" data-view="${view}">
    <h1 id="copy" tabindex="-1" class="${cap>125?'dense':cap>95?'medium':''}"><span class="sr">${esc(label)}</span><span aria-hidden="true">${text}</span></h1>
    <div class="footline">
      <span>${esc(when(c,l))}</span>
      <span class="view-key">${view==='proof'?
        `<span class="before">${c.first}</span>${icon('right',15)}<span class="after">${c.last}</span>`:
        (es?'Edición ':'Edition ')+(old?c.first:c.last)}</span>
    </div>
  </div>`;
}
export function side(s){
  const {current:c,l,tab}=s,es=l==='es';
  const name=place(c.series,l);
  let inner='';
  if(tab==='plot'){
    inner=`${bars(c,l)}
      <div class="story"><b>${esc(tag(c,l))}</b><span>${esc(stripNote(c,l))}</span></div>`;
  }else if(tab==='data'){
    inner=`<div class="grid-table">${table(c,l)}</div><p class="help-text">${esc(difference(c,l))} ${esc(warning(c,l))}</p>`;
  }else if(tab==='words'){
    inner=`<div class="words"><h3>${es?'Texto alternativo':'Alt text'}</h3><p>${esc(alt(c,l))}</p>
    <h3>${es?'Descripción completa':'Long description'}</h3><p>${esc(reading(c,l))}</p>
    <p class="help-text">${esc(limit(c,l))}</p></div>`;
  }else{
    inner=`<p class="cite">${esc(credit(c,l))}</p>${sources(c,l)}`;
  }
  const tabs=[['plot',es?'Gráfico':'Chart'],['data',es?'Tabla':'Table'],['words',es?'Texto':'Text'],['source',es?'Fuentes':'Sources']];
  return `<div id="side">
   <div class="chart-heading">
    <h2 id="chart-title">${es?'Variación por edición':'Change by edition'}</h2>
    <div class="choices" role="group" aria-label="${es?'Ver las cifras':'View the numbers'}">
    ${tabs.map(([id,title])=>`<button type="button" data-tab="${id}" aria-pressed="${tab===id}" aria-controls="chart-panel">${title}</button>`).join('')}
    </div>
   </div>
   <div id="chart-panel" class="tab-${tab}">
     <p class="subtitle">${esc(name)} · ${esc(unit(c,l))} · ${esc(when(c,l))}</p>
     ${inner}
   </div>
  </div>`;
}
export function narrative(s){
  const {current:c,l,view,verified}=s,es=l==='es',official=c.origin==='census';
  return `<section class="review" aria-label="${es?'Revisión del pie del gráfico':'Chart caption review'}">
    <div class="story-col">
      <div class="lede-label">
        <span class="source-indicator">${icon('edit',16)} ${official?(es?'Pie de ejemplo':'Example caption'):(es?'Pie del archivo':'CSV caption')}</span>
        <div class="choices" role="group" aria-label="${es?'Redacción':'Wording'}">
         ${mode('old',es?'Antes':'Before',view==='old')}
         ${mode('proof',es?'Cambios':'Edits',view==='proof')}
         ${mode('new',es?'Ahora':'After',view==='new')}
        </div>
      </div>
      ${proof(s)}
      <div class="run-tools">
        <button type="button" id="prepare" class="primary"${!c.ready?' disabled':''}>${es?'Preparar corrección':'Prepare correction'}${icon('right',22)}</button>
        ${official?`<button id="proof" type="button" class="link-button">${icon(verified?'check':'scan',19)}${verified?(es?'Filas cotejadas':'Rows checked'):(es?'Cotejar filas':'Check source rows')}</button>`:''}
      </div>
      <button class="under check-copy" type="button" id="check-copy"${!c.ready?' disabled':''}>${icon('edit',17)}${es?'Revisar pie de gráfico y texto alternativo':'Check my caption and alt text'}</button>
      ${!c.ready?`<p role="status" class="issue">${esc(difference(c,l))}</p>`:''}
    </div>
    <section class="chart" aria-labelledby="chart-title">${side(s)}</section>
  </section>`;
}
export function askLine(s){
  const {current:c,l}=s,es=l==='es',enabled=s.provider&&c.origin==='census';
  const prompt=es?'¿Qué cambió?':'What changed?';
  const chips=es?[['scan','¿Dónde cambió el signo?'],['largest','Mayor ajuste'],['short','Texto alternativo'],['limits','¿Por qué cambió?']]:
                   [['scan','Where did the sign flip?'],['largest','Largest revision'],['short','Alt text'],['limits','Why did it change?']];
  return `<section id="agent" aria-labelledby="desk-label">
    <form id="request" novalidate>
      <div class="ask-brand"><label for="question" id="desk-label">${es?'Pregunta a la mesa':'Ask the desk'}</label>
       <button id="status" type="button" aria-label="${enabled?esc(s.provider.model):(es?'Modelo local Pencil 1':'Local model Pencil 1')} · ${es?'Ajustes del modelo':'AI model settings'}" title="${es?'Ajustes del modelo y API key':'Model settings and API key'}"><i></i>${enabled?esc(s.provider.model):(es?'Modelo local':'Local model')}${icon('settings',15)}</button></div>
      <div class="question-line">
        <input id="question" data-agent-check="input" name="message" type="text" maxlength="280" aria-labelledby="desk-label" required placeholder="${prompt}" spellcheck="false" autocomplete="off">
        <button class="submit" type="submit" data-agent-check="send" aria-label="${es?'Preguntar':'Ask'}">${icon('send',24)}</button>
      </div>
      <div class="prompts">
       ${chips.map(([id,title])=>`<button data-ask="${id}" type="button">${title}</button>`).join('')}
      </div>
    </form>
    <div id="feedback" hidden tabindex="-1"></div>
  </section>`;
}
export function page(s,exercise=''){
  const {current:c,l,theme}=s,es=l==='es',light=theme==='light';
  return `<header class="mast">
    <div class="nameplate">${mark}<span>Lede<i>Turn</i></span></div>
    <span class="byline">${es?'Mesa de corrección de gráficos':'Chart correction desk'}</span>
    <nav aria-label="${es?'Herramientas':'Tools'}">
      <button type="button" id="open" class="open">${icon('folder',19)}${es?'Abrir datos':'Open data'}</button>
      <button type="button" id="guide" class="guide" aria-label="${es?'Guía de uso':'Guide'}">${icon('help',19)} <span>${es?'Guía':'Guide'}</span></button>
      <div class="lang">
       <button type="button" id="lang" title="${es?'English':'Español'}" aria-label="${es?'EN · English':'ES · Español'}" lang="${es?'en':'es'}">${es?'EN':'ES'}</button>
       ${titled('theme',es?(light?'Modo oscuro':'Modo claro'):(light?'Dark theme':'Light theme'),light?'darker':'lighter')}
      </div>
    </nav>
  </header>
  <main>
    ${exercise}
    ${placeControls(s)}
    <div id="notice" hidden></div>
    ${narrative(s)}
    ${askLine(s)}
  </main>
  <footer class="foot">
    <span>${c.origin==='census'?(es?'Fuente · U.S. Census Bureau, estimaciones de población residente, ediciones 2022–2026.':'Source · U.S. Census Bureau, resident population estimates, 2022–2026 editions.'):(es?'Archivo CSV local. Los datos importados se quedan en este equipo.':'Local CSV. Your imported data stays on this device.')}</span>
    <button class="under" id="network" type="button">${es?'Cómo funciona la red':'How the network works'}${icon('layers',17)}</button>
  </footer>`;
}
