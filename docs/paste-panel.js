import {pick}from './press/series.js';
import {sign,place,unit,when,math,sourceText}from './press/copy.js';
import {esc,table,credit}from './press/figure.js';
import {fields,invalidCopy,comparePair,readyText,compareText}from './press/paste.js';
import {approve,report,label,reason,pairTitle,agreement}from './press/handoff.js';
import {icon}from './press/icons.js';
import {wrap}from './panels.js';
import {plateWords,paintPlate}from './press/plate.js';

const blank=()=>({caption:'',alt:''});
const both=v=>({caption:v,alt:v});
const button=(id,key,name,cls='under')=>`<button id="pc-${id}" type="button" class="${cls}">${icon(key,19)}${name}</button>`;
const get=id=>document.getElementById('pc-'+id);
const join=draw=>fields.map(draw).join('');
const checked=v=>v?' checked':'';
function highlight(r){
  if(!r.quote)return esc(r.text);
  return esc(r.text.slice(0,r.start))+'<mark>'+esc(r.quote)+'</mark>'+esc(r.text.slice(r.stop));
}
function sample(c,l){
  if(c.origin==='census'&&c.series.key==='15-2023'&&c.rows.some(r=>r.year===2024)&&c.last===2026){
    return l==='en'?{caption:'Hawaii lost 3,311 residents between 2022 and 2023.',
      alt:'Hawaii gained 1,028 residents between 2022 and 2023.'}:
      {caption:'Hawái perdió 3.311 habitantes entre 2022 y 2023.',
       alt:'Hawái ganó 1.028 habitantes entre 2022 y 2023.'};
  }
  const old=c.rows.find(r=>r.delta!==null&&r.delta!==c.now.delta)||c.old;
  return {caption:readyText(c,c.now,l).caption,alt:readyText(c,old,l).alt};
}
// The link opens a reading exercise, leaving the rest of the desk usable.
// Only an explicit review starts the local agents and opens a dialog.
export function practiceLead(c,l){
  if(!c.ready||c.origin!=='census'||c.series.key!=='15-2023'||c.first!==2023||c.last!==2026)return '';
  const t=(en,es)=>pick(l,en,es);
  const {parts}=comparePair(c,sample(c,l),l);
  return `<section id="practice" aria-label="${t('Practice copy','Textos de práctica')}">
    <div class="pc-lead-title">
      <strong>${t('Practice copy','Textos de práctica')}</strong>
      <p>${t('Which claim fits the 2026 release?','¿Qué frase corresponde a la edición de 2026?')}</p>
    </div>
    <div class="pc-lead-grid">${join(k=>`<div class="pc-quote ${parts[k].kind==='match'?'pc-same':'pc-change'}">
      <strong>${label(k,l)}</strong><p>${highlight(parts[k])}</p></div>`)}</div>
    <div class="pc-lead-actions">
      <button type="button" class="primary" id="review-pair" aria-haspopup="dialog">${t('Review both texts','Revisar los textos')}${icon('right',20)}</button>
      <button type="button" class="under" id="hide-pair">${t('Hide exercise','Ocultar ejercicio')}</button>
    </div>
  </section>`;
}
function clipping(c,l){
  const t=(en,es)=>pick(l,en,es);
  return `<figure class="pc-plate">
    <canvas id="pc-preview" width="1600" height="900" role="img" aria-label="${esc(plateWords(c,l).alt)}" hidden></canvas>
    <figcaption class="quiet"><span id="pc-plate-note" role="status">${t('Preparing the graphic…','Preparando el gráfico…')}</span></figcaption>
  </figure>`;
}
function evidence(c,l,receipts,preview=false){
  const t=(en,es)=>pick(l,en,es);
  // A closed work session has no links that could take a draft off-screen.
  return `<details class="pc-evidence" id="pc-details"><summary>${preview?t('Preview the graphic and check the source','Ver gráfico y comprobar la fuente'):t('See the arithmetic and sources','Ver operaciones y fuentes')}</summary>
    ${preview?clipping(c,l):''}
    ${table(c,l)}<p class="quiet">${esc(credit(c,l))}</p>
    <ol class="sources">${c.rows.map(r=>`<li><span>${r.year}</span> <strong>${math(r,l)}</strong>
      <small>${esc(sourceText(c,r,l))}</small></li>`).join('')}</ol>
    ${c.incomplete?`<p class="issue">${t('Some intermediate data are missing.','Faltan datos intermedios.')}</p>`:''}
    <p class="quiet">${t('Folio requested the comparison from Reporter and the reading from Reader before this form opened. Both used the local model. Only this page examines the pasted text.',
    'Antes de abrir este formulario, Folio pidió la comparación a Reporter y la lectura a Reader. Ambos usaron el modelo local. Solo esta página coteja el texto pegado.')}</p>
    <p><strong>Reporter</strong> · ${esc(receipts.change)}</p>
    <p><strong>Reader</strong> · ${esc(receipts.description)}</p>
    </details>`;
}
function scope(c,l,demo){
  const t=(en,es)=>pick(l,en,es);
  return `<div class="pc-scope"><div><strong>${esc(place(c.series,l))}</strong><span>${esc(when(c,l))} · ${esc(unit(c,l))}</span></div>
    <div><span>${t('Target edition','Edición elegida')} ${c.last}</span><strong>${sign(c.now.delta,l)}</strong></div></div>
    ${demo?`<p class="pc-demo">${t('Practice copy','Textos de práctica')} · ${c.origin==='census'?t('Census data','Datos del Censo'):t('Your CSV','Tu CSV')}</p>`:''}`;
}
function firstCopy(key,part,l){
  const t=(en,es)=>pick(l,en,es),state=part.kind==='match'?'same':part.value===null?'unknown':'change';
  return `<section class="pc-quote pc-${state}"><h3>${label(key,l)}</h3>
    <div class="pc-total">${part.value!==null?sign(part.value,l):'—'} <strong>${reason(part,l)}</strong></div>
    <p class="pc-clipping">${part.text?highlight(part):`<i>${t('Empty','En blanco')}</i>`}</p>
    <p class="quiet">${agreement(part,l)}</p></section>`;
}
function diffText(str){
  return str.replace(/ /g,'·').replace(/\t/g,'⇥').replace(/\n/g,'↵').replace(/\u00a0/g,'⍽').replace(/\u202f/g,'␠');
}
export function differenceMarkup(comparison,l){
  const t=(en,es)=>pick(l,en,es);
  if(comparison.same)return `<span class="pc-success">${icon('check',18)}${t('Exact text match','Texto idéntico')}</span>`;
  const a=Array.from(comparison.expected),b=Array.from(comparison.seen);
  const print=x=>x.length?`<bdi>${esc(diffText(x.slice(0,60).join('')))}${x.length>60?'…':''}</bdi>`:`<i>${t('nothing','nada')}</i>`;
  const at=comparison.start+1;
  const nonprinting=[a[0],b[0]].map(c=>c?'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0'):'—');
  return `<strong>${t('Difference at character','Diferencia en el carácter')} ${at}</strong>
    <span>${t('Expected','Aprobado')} · ${print(a)}</span><span>${t('Pasted','Pegado')} · ${print(b)}</span>
    ${[a[0],b[0]].some(v=>v&&/[\s\p{M}\p{Z}\p{Cf}]/u.test(v))?`<small>${t('First different characters','Primeros caracteres distintos')} · ${nonprinting.join(' / ')}</small>`:''}`;
}

// The controller is owned by one modal. No pasted content is stored in desk
// state, links, web storage, a worker message or an agent conversation.
export function pastedDesk({c,l,receipts,example=false,show,finish,saveAs}){
  const t=(en,es)=>pick(l,en,es);
  const originalExample=sample(c,l);
  const work={demo:example,original:example?{...originalExample}:blank(),back:blank(),keep:both(false),checked:false};
  let rendered=null;
  async function renderPlate(){
    const canvas=get('preview'),note=get('plate-note');
    if(!canvas||rendered===canvas)return;
    rendered=canvas;
    const download=get('png');
    if(download)download.disabled=true;
    try{
      await paintPlate(canvas,c,l);
      if(!canvas.isConnected)return;
      canvas.hidden=false;
      note.textContent=t('One change, 1600 × 900. When using the PNG, add the approved alt text in your editor.',
        'Una variación, 1600 × 900. Si usas el PNG, añade el texto alternativo aprobado en tu editor.');
      if(download)download.disabled=false;
    }catch{
      note.textContent=t('Graphic unavailable. Review the data in the table or the HTML report.',
        'Gráfico no disponible. Consulta los datos en la tabla o el informe HTML.');
      if(download)download.hidden=true;
    }
  }
  let mode=example?'compare':'edit',review=example?comparePair(c,work.original,l):null;
  let approved=null,done=false,discarding=false,showDifferences=false;
  function readFields(){
    const copy=mode==='edit'?work.original:mode==='check'?work.back:null;
    if(copy)for(const key of fields)if(get(key))copy[key]=get(key).value;
    if(mode==='edit'&&work.demo)work.demo=fields.every(k=>work.original[k]===originalExample[k]);
    if(mode==='compare'){
      for(const key of fields)work.keep[key]=!!get('keep-'+key)?.checked;
      work.checked=!!get('confirmed')?.checked;
    }
  }
  function alert(message,id){
    const n=get('issue');
    n.hidden=false;n.textContent=message;
    if(id)get(id)?.focus();else n.focus();
    n.scrollIntoView({block:'nearest'});
  }
  const issue='<div id="pc-issue" role="alert" class="issue" hidden tabindex="-1"></div>';
  function input(key,prefix=''){
    const placeholder=key==='caption'?t('Paste the visible caption','Pega el pie visible'):t('Paste the text alternative','Pega el texto alternativo');
    return `<label class="pc-field" for="pc-${key}"><span>${prefix}${label(key,l)}</span>
      <textarea id="pc-${key}" rows="4" autocomplete="off" spellcheck="false" autocapitalize="off" translate="no" dir="auto" placeholder="${placeholder}" aria-describedby="pc-guidance"></textarea></label>`;
  }
  function editPage(){
    return `<p class="pc-intro">${t('Paste two descriptions of one change over these dates. If a field is missing, leave it blank.',
      'Pega dos descripciones de una misma variación en estas fechas. Puedes dejar vacío el campo que falte.')}</p>
      <div class="pc-grid">${join(k=>input(k))}</div>
      <p id="pc-guidance" class="quiet">${t('Plain text, up to 1,600 characters per field. Try a change like “'+sign(c.now.delta,l)+'”. Only this tab reads the pasted text. Closing clears it.',
        'Texto plano, hasta 1.600 caracteres por campo. Prueba con una variación como «'+sign(c.now.delta,l)+'». El texto se lee en esta pestaña y se borra al cerrarla.')}</p>
      ${issue}
      <div class="action-line">
        ${button('compare','scan',t('Compare the two texts','Comparar los textos'),'primary')}
        ${button('try','replay',t('Try an example','Probar un ejemplo'))}
      </div>
      <details><summary>${t('Which changes can it read?','¿Qué variaciones reconoce?')}</summary>
        <p>${t('Use one exact whole count with a sign or a verb such as “gained” or “fell by”. Use a comma for thousands in English. Choose the Spanish desk for a period as a grouping mark. Percentages, rounded changes and several amounts in a sentence need editorial review.',
        'Usa un número entero exacto con signo o un verbo como «ganó» o «bajó en». En español, separa los miles con punto. En la mesa en inglés se usa la coma. Revisa a mano porcentajes, redondeos y oraciones con varias cifras.')}</p>
        <p>${t('This tool checks one change. For a comparison of multiple editions with a table, use Prepare correction on the desk.',
        'Esta herramienta revisa una sola variación. Si necesitas comparar varias ediciones con una tabla, usa Preparar corrección en la mesa.')}</p>
      </details>${evidence(c,l,receipts)}`;
  }
  function comparePage(){
    const texts=join(k=>{
      const staying=review.parts[k].kind==='match';
      return `<div class="pc-proposal"><h3>${label(k,l)}</h3>
        <p class="pc-passage" id="pc-next-${k}" dir="auto" translate="no" aria-live="polite">${esc(work.keep[k]?work.original[k]:review.proposal[k])}</p>
        ${staying?`<label class="pc-tick"><input id="pc-keep-${k}" type="checkbox"${checked(work.keep[k])}>
        <span>${k==='caption'?t('Keep my original caption','Conservar mi pie original'):t('Keep my original alt text','Conservar mi texto alternativo')}</span></label>
        ${k==='alt'?`<p id="pc-context" class="quiet" role="status"${work.keep.alt?'':' hidden'}>${t(
          'A number on its own may leave out the subject, unit or dates. Check what a reader can learn without seeing the graphic.',
          'Una cifra suelta puede omitir el tema, la unidad o las fechas. Comprueba qué entendería alguien que no ve el gráfico.')}</p>`:''}`:''}</div>`;
    });
    return `<div class="pc-grid pc-pair">${join(k=>firstCopy(k,review.parts[k],l))}</div>
      <p class="quiet">${t('Only the highlighted count and direction are compared. A shared number cannot establish a source. Check the subject, dates and unit yourself.',
        'Solo se cotejan la cifra y el sentido resaltados. Una cifra puede repetirse en varias fuentes. Confirma el tema, las fechas y la unidad.')}</p>
      ${evidence(c,l,receipts,true)}
      <div class="pc-section"><h3>${t('Proposed wording for','Propuesta para')} ${c.last}</h3>
        ${button('edit','prev',t('Edit the inputs','Editar los originales'))}</div>
      <div class="pc-grid">${texts}</div>
      <p class="quiet">${t('For a graphic showing one change. Keep dated historical reporting in context. A complex chart may also need a long description and a table.',
        'Para un gráfico de una sola variación. Conserva en contexto las estimaciones históricas. Un gráfico complejo puede necesitar también una descripción extensa y una tabla.')}</p>
      <label class="pc-tick pc-accept"><input type="checkbox" id="pc-confirmed"${checked(work.checked)}>
        <span>${t('I checked the context and both readings against the graphic.', 'Revisé el contexto y ambos textos frente al gráfico.')}</span></label>
      ${issue}
      <div class="action-line">${button('approve','check',t('Approve both texts','Aprobar ambos textos'),'primary')}</div>
      <p class="quiet">${t('This decision is local. It does not change a published page or approve the multi-edition figure.',
        'La decisión queda aquí. No modifica la página publicada ni aprueba el gráfico de varias ediciones.')}</p>`;
  }
  function returnPage(){
    const actions=join(k=>`<section class="pc-copy"><h3>${label(k,l)}</h3>
      <p id="pc-approved-${k}" class="pc-passage" dir="auto" translate="no">${esc(approved[k])}</p>
      ${button('copy-'+k,'duplicate',k==='caption'?t('Copy caption','Copiar pie'):t('Copy alt text','Copiar texto alternativo'))}
      <div id="pc-manual-${k}"></div>
      ${input(k,t('Paste back · ','Volver a pegar · '))}
      <div class="pc-diff" id="pc-diff-${k}" hidden></div></section>`);
    return `<p class="pc-intro" id="pc-guidance">${t('Copy each approved text into your editor. Paste both fields back here to catch an old value or even a stray space.',
      'Lleva cada texto aprobado a tu editor. Pega aquí lo que quedó en ambos campos para detectar una cifra anterior o incluso un espacio de más.')}</p>
      <div class="pc-grid pc-reread">${actions}</div>${issue}
      <p class="quiet">${t('Only line endings are normalized. A dot (·) in the difference marks a space. The desk cannot read a live page.',
        'Solo se normalizan los saltos de línea. En la diferencia, un punto (·) indica un espacio. La mesa no lee la página publicada.')}</p>
      <div class="action-line">${button('recheck','check',t('Check pasted text','Cotejar lo pegado'),'primary')}
      ${button('revise','prev',t('Review my choices','Revisar mis decisiones'))}</div>
      <div id="pc-finish" hidden tabindex="-1" role="status">
        <h3>${t('Both fields match','Ambos campos coinciden')}</h3>
        <p>${t('The pasted texts match the two approved versions. The private report includes both of those texts and the figures. Share it deliberately.',
        'Los textos pegados coinciden con los dos aprobados. El informe privado incluye esos textos y las cifras. Compártelo solo con quien corresponda.')}</p>
        ${clipping(c,l)}
        <div class="action-line">
          ${button('png','save',t('Save graphic as PNG','Guardar gráfico PNG'),'secondary')}
          ${button('download','save',t('Save check as HTML','Guardar cotejo en HTML'),'secondary')}
          ${button('done','close',t('Close and clear','Cerrar y borrar'))}
        </div>
      </div>`;
  }

  function draw(next){
    rendered=null;
    mode=next;done=false;discarding=false;showDifferences=false;
    const title=mode==='edit'?t('Check your chart copy','Revisa los dos textos'):
      mode==='compare'?pairTitle(review.pair,l):t('Check your final copy','Coteja el texto final');
    const screen=mode==='edit'?editPage():mode==='compare'?comparePage():returnPage();
    const prompt=`<div class="pc-discard" id="pc-discard" hidden tabindex="-1">
      <h3>${t('Clear this check?','¿Borrar este cotejo?')}</h3>
      <p>${t('Closing clears the pasted text and choices. Saved files are unchanged.',
        'Al cerrar se descartan los textos y las decisiones. Los archivos guardados quedan intactos.')}</p>
      <div class="action-line">${button('continue','prev',t('Keep working','Seguir revisando'),'secondary')}
        ${button('forget','close',t('Clear and close','Borrar y cerrar'))}</div></div>`;
    show(wrap({l},title,prompt+`<div id="pc-screen">${scope(c,l,work.demo)}${screen}</div>`,'paste'),'paste');
    if(mode==='compare')get('details').addEventListener('toggle',event=>{
      if(event.currentTarget.open&&event.currentTarget.isConnected)renderPlate();
    });
    if(mode!=='compare')for(const k of fields)get(k).value=(mode==='edit'?work.original:work.back)[k];
  }
  function invalid(copy){
    for(const k of fields){
      const e=invalidCopy(copy[k]);
      if(!e)continue;
      const msg=e==='length'?t('Please shorten this field to 1,600 characters.','Acorta este campo a 1.600 caracteres.'):
        t('Use plain text without hidden controls.','Usa texto plano sin caracteres de control ocultos.');
      alert(label(k,l)+' · '+msg,k);return true;
    }
    return false;
  }
  function compare(){
    if(invalid(work.original))return;
    if(fields.every(k=>!work.original[k].trim()))return alert(t('Paste a caption or alt text first.','Pega el pie o el texto alternativo.'),'caption');
    review=comparePair(c,work.original,l);
    // A second look at the inputs invalidates the decision, never the
    // text the editor brought back. It must be compared again explicitly.
    work.checked=false;work.keep=both(false);approved=null;
    draw('compare');
  }
  function differences(){
    if(invalid(work.back))return;
    const result=fields.map(k=>compareText(approved[k],work.back[k]));
    for(const [i,k]of fields.entries()){
      const n=get('diff-'+k);n.hidden=false;
      n.dataset.same=String(result[i].same);
      n.innerHTML=differenceMarkup(result[i],l);
      get(k).setAttribute('aria-describedby','pc-guidance pc-diff-'+k);
    }
    showDifferences=true;done=result.every(x=>x.same);
    get('finish').hidden=!done;
    if(done){
      renderPlate();
      get('finish').focus();get('finish').scrollIntoView({block:'start'});
    }else{
      const k=fields[result.findIndex(x=>!x.same)];
      const diff=result[fields.indexOf(k)],box=get(k);
      const first=Array.from(box.value).slice(0,diff.start).join('').length;
      box.focus();box.setSelectionRange(first,first+diff.seen.length);
      box.scrollIntoView({block:'center'});
    }
  }
  function update(element){
    if(mode==='compare'&&element.id.startsWith('pc-keep-')){
      const key=element.id.slice('pc-keep-'.length);
      get('next-'+key).textContent=element.checked?work.original[key]:review.proposal[key];
      if(key==='alt')get('context').hidden=!element.checked;
      get('confirmed').checked=false;
    }
    if(get('issue'))get('issue').hidden=true;
    if(mode==='edit'&&work.demo&&fields.some(k=>get(k).value!==originalExample[k])){
      work.demo=false;get('screen').querySelector('.pc-demo')?.remove();
    }
    if(mode==='check'&&showDifferences){
      done=false;get('finish').hidden=true;
      const k=fields.find(key=>element===get(key));
      if(k){
        const n=get('diff-'+k);n.hidden=true;n.replaceChildren();
        element.setAttribute('aria-describedby','pc-guidance');
      }
    }
    const message=document.getElementById('panel-message');
    if(message)message.textContent='';
  }
  async function copy(key){
    const n=get('manual-'+key),text=approved[key];
    n.replaceChildren();
    try{
      await navigator.clipboard.writeText(text);
      if(n.isConnected)document.getElementById('panel-message').textContent=label(key,l)+' · '+t('Copied','Texto copiado');
    }catch{
      if(!n.isConnected)return;
      const box=document.createElement('textarea');
      box.value=text;box.readOnly=true;
      const message=t('Select and copy the approved text.','Selecciona y copia el texto aprobado.');
      box.setAttribute('aria-label',message);
      n.textContent=message;n.append(box);box.focus();box.select();
    }
  }
  let focusId='';
  function toggle(enable){
    discarding=enable;
    const screen=get('screen'),warning=get('discard');
    if(discarding)focusId=document.activeElement?.id||'';
    screen.hidden=enable;warning.hidden=!enable;
    if(enable)get('continue').focus();
    else (document.getElementById(focusId)||document.getElementById('panel-title')).focus();
  }
  function requestClose(){
    if(discarding)return toggle(false);
    readFields();
    if((!work.demo&&fields.some(k=>work.original[k].length))||fields.some(k=>work.back[k].length))return toggle(true);
    finish();
  }
  function onClick(id){
    const cmd=id.slice(3);
    if(discarding){
      if(cmd==='forget')return finish();
      if(cmd==='continue')toggle(false);
      return;
    }
    readFields();
    if(get('issue'))get('issue').hidden=true;
    if(mode==='edit'){
      if(cmd==='try'){
        if(fields.some(k=>work.back[k].length))return alert(t('Close and clear this check before loading an example.',
          'Cierra y borra el cotejo antes de cargar un ejemplo.'));
        if(!work.demo&&fields.some(k=>work.original[k].length))return alert(t('Clear both fields before loading the example.','Vacía ambos campos para cargar el ejemplo.'));
        work.original={...originalExample};work.demo=true;return compare();
      }
      if(cmd==='compare')return compare();
    }else if(mode==='compare'){
      if(cmd==='edit')return draw('edit');
      if(cmd==='approve'){
        if(!work.checked)return alert(t('Check the context and confirm your review above.','Revisa el contexto y confirma la casilla.'),'confirmed');
        approved=approve(c,l,work.original,work.keep,work.checked);
        draw('check');
      }
    }else if(mode==='check'){
      if(cmd==='revise'){work.checked=false;return draw('compare')}
      if(cmd==='copy-caption'||cmd==='copy-alt')return copy(cmd.slice(5));
      if(cmd==='recheck')return differences();
      if(cmd==='done'&&done)return finish();
      if((cmd==='download'||cmd==='png')&&done){
        if(invalid(work.back))return;
        if(!fields.every(k=>compareText(approved[k],work.back[k]).same)){
          done=false;get('finish').hidden=true;return differences();
        }
        if(cmd==='png'){
          const canvas=get('preview');
          if(!canvas||canvas.hidden)return;
          canvas.toBlob(blob=>{
            if(!canvas.isConnected||!done)return;
            if(!blob)return alert(t('Unable to export the graphic.','No se pudo exportar el gráfico.'));
            saveAs(blob,'ledeturn-'+c.series.key+'-'+c.last+'-'+l+'.png','image/png');
          },'image/png');
          return;
        }
        saveAs(report(c,l,work),'ledeturn-'+(l==='es'?'cotejo':'copy-check')+'-'+c.last+'.html','text/html');
      }
    }
  }
  draw(mode);
  return {onClick,update,requestClose};
}
