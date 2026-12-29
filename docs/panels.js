import {pick,editorialQueue,directionCase,ref,address,select}from './press/series.js';
import {place,num,sign,unit,when,caption,alt,reading,limit,routeSummary,note,tag,warning}from './press/copy.js';
import {esc,table,sources,credit,bars}from './press/figure.js';
import {icon}from './press/icons.js';
import {overview,describe}from './press/watch.js';
import {header}from './press/import.js';
import {option,titled,jump}from './layout.js';
import {router,models}from './agents/config.js';
const button=(id,key,text,style='secondary')=>`<button type="button" id="${id}" class="${style}">${icon(key)}${text}</button>`;
const small=(id,key,text)=>button(id,key,text,'under');
export function wrap(s,title,inside,kind){
  const es=s.l==='es';
  return `<div class="panel-in view-${kind}"><div class="title-row"><h2 id="panel-title" tabindex="-1">${esc(title)}</h2>${titled('close',es?'Cerrar':'Close','close')}</div>
    <div class="panel-body">${inside}</div>
    <p role="status" aria-atomic="true" id="panel-message"></p>
  </div>`;
}
export function files(s){
  const es=s.l==='es';
  return wrap(s,es?'Abrir datos':'Open data',`
    <p>${es?'Abre un CSV o vuelve a comprobar una entrega que guardaste en LedeTurn. Los archivos se leen en esta pestaña.':'Open a CSV or check a file you saved in LedeTurn. Files are read in this tab.'}</p>
    <div class="file-chooser">
     <label for="local-file">${es?'Archivo local · CSV, HTML o JSON':'Local file · CSV, HTML or JSON'}</label>
     <input type="file" id="local-file" accept=".csv,.json,.html" aria-describedby="size-hint">
     <small id="size-hint">${es?'Hasta 256 KiB en UTF-8. Los datos nuevos sustituyen la revisión en pantalla y desconectan el modelo externo.':'Up to 256 KiB, UTF-8. New data replaces the current review and disconnects the external model.'}</small>
    </div>
    <p>${es?'Para comprobar una entrega hecha con tus datos, abre primero el CSV original y después el HTML o JSON. Añade las nuevas ediciones al final del CSV sin mover las filas anteriores.':'For work based on your data, open the original CSV first, then its saved HTML or JSON. Append new editions at the end of the CSV without moving earlier rows.'}</p>
    <div class="action-line">${button('review-batch','layers',es?'Revisar varios gráficos':'Review saved figures')}${s.batch?`<small>${es?'En la lista':'In this list'} · ${s.batch.items.length}</small>`:''}</div>
    <details>
      <summary>${es?'Cómo preparar un CSV':'Prepare your CSV'}</summary>
      <p>${es?'Una fila por edición y serie. Copia esta cabecera exacta.':'One row per edition per series. Use this exact header.'}</p>
      <code>${header}</code>
      <p>${es?'Mantén el mismo nombre, unidad y fechas en cada serie. Introduce la edición como año de cuatro cifras y el período en formato AAAA-MM-DD. Las dos últimas columnas son niveles enteros con hasta doce cifras, sin separadores. Para un dato ausente deja la celda en blanco.':'Keep name, unit and dates constant within each series. Use a four-digit release year, dates as YYYY-MM-DD and two whole-number levels of up to twelve digits, without separators. Leave a cell empty for a missing value.'}</p>
      <p>${es?'Se admiten de 2 a 12 ediciones por serie, hasta 1.000 filas en total y nombres de 64 caracteres. Las unidades admiten 26. Si un campo incluye comas, enciérralo entre comillas dobles.':'Use 2–12 editions per series and up to 1,000 rows. Use up to 64 characters in names and 26 in units. Quote a field containing commas with double quotes.'}</p>
    </details>
    <div class="action-line">
      ${button('sample-csv','save',es?'CSV de ejemplo':'Sample CSV')}
      ${small('reset-data','replay',es?'Abrir el censo':'Open Census data')}
    </div>
    <p class="quiet">${es?'La actividad portuaria del ejemplo CSV es ficticia. Las tablas del censo son públicas y corresponden a estimaciones oficiales.':'The sample CSV contains fictional pier traffic. The Census tables contain official public estimates.'}</p>`,'files');
}
export function batch(s){
  const t=(a,b)=>pick(s.l,a,b),sample=s.batch?.sample;
  const results=s.batch?.items||[];
  const counts=results.length?overview(results.map(x=>x.check)):null;
  const title=t('Review saved figures','Revisar gráficos guardados');
  const link=(index,item,which,label)=>{
    if(!item[which])return '';
    return `<button class="under" type="button" data-watch="${index}" data-version="${which}" aria-describedby="check-${index}">${label}</button>`;
  };
  const line=({file,check:x},i)=>{
    const {name,notes}=describe(x,s.l);
    const action=x.review?t('Review','Revisar'):t('Checked','Comprobado');
    return `<li class="watch-card${x.review?' flag':''}">
      <div class="watch-ref"><strong>${action}</strong><bdi dir="auto">${esc(sample?t('Example ','Ejemplo ')+(i+1):file)}</bdi></div>
      <h3 id="check-${i}">${esc(name)}${x.match?' · '+x.language.toUpperCase():''}</h3>
      ${notes.map((note,j)=>`<p${j===1?' class="watch-values"':''}>${esc(note)}</p>`).join('')}
      ${x.match?`<div class="action-line">
        ${link(i,x,'saved',t('View saved pair','Ver par guardado'))}
        ${link(i,x,'since',t('Review later editions','Ver ediciones posteriores'))}
      </div>`:''}
    </li>`;
  };
  const result=counts?`
    <div class="watch-count">
      <p class="callout">${t('For review','Para revisar')} · ${counts.review} / ${counts.count}</p>
      <p>${t('With later editions','Con ediciones posteriores')} · ${counts.newer}
      <br>${t('Changed amount','Variación distinta')} · ${counts.changed}
      <br>${t('Unverified','Sin verificar')} · ${counts.unverified}</p>
      ${sample?`<p class="quiet">${t('Practice files generated from Census snapshots.','Archivos de práctica creados con ediciones del censo.')}</p>`:''}
      ${small('clear-batch','close',t('Clear list','Vaciar lista'))}
    </div>
    <ol class="watch-list">${results.map(line).join('')}</ol>`:'';
  return wrap(s,title,`
    <p>${t('Check the last change in each saved figure against the same dates in newer editions. Files stay here.','Compara la última variación de cada gráfico con las ediciones posteriores para las mismas fechas. Los archivos se quedan aquí.')}</p>
    <div class="file-chooser">
      <label for="check-files">${t('Figures or records · HTML or JSON','Gráficos o fichas · HTML o JSON')}</label>
      <input type="file" multiple id="check-files" accept=".html,.json" aria-describedby="batch-hint">
      <small id="batch-hint">${t('Up to 50 files of 256 KiB each. A new selection replaces the list.','Hasta 50 archivos de 256 KiB cada uno. Otra selección reemplaza la lista.')}</small>
    </div>
    ${s.book.origin==='census'?small('example-batch','layers',t('Try four practice files','Probar con cuatro ejemplos')):''}
    ${result}
    <p><a href="./edition-watch.html" download="edition-watch.html">${t('Download Edition Watch','Descargar Edition Watch')}</a> · ${t('Compare saved wording and pass a review to another editor offline. The download includes the practice files only.','Compara textos y pasa la revisión a otra persona sin conexión. La descarga solo incluye los ejemplos.')}</p>
    <p class="quiet">${t('Matching files reproduce here with these rows and this version of LedeTurn. This cannot verify authorship. The list clears when you switch sources or leave.','Los archivos que coinciden se reproducen con estas filas y esta versión de LedeTurn. Esto no confirma la autoría. La lista se borra al cambiar de fuente o al salir.')}</p>
    ${small('back-files','prev',t('Open data','Abrir datos'))}`,'watch');
}
export function guide(s){
  const es=s.l==='es';
  return wrap(s,es?'Cómo revisar un gráfico':'Review a chart',`
   <p class="callout">${es?'El período observado se mantiene fijo. Cada barra muestra lo que una edición distinta dice sobre ese mismo período.':'Hold the observation window still. Each bar shows what a different edition says about those same dates.'}</p>
   <ol class="sequence">
    <li><b>${es?'Elige la comparación.':'Choose a comparison.'}</b> ${es?'Selecciona lugar, período y dos ediciones. La variación es el nivel final menos el inicial dentro de una misma edición.':'Pick a place, observation window and two editions. The change is the later level minus the earlier level within one edition.'}</li>
    <li><b>${es?'Lee el historial.':'Read the history.'}</b> ${es?'La tinta tachada indica la redacción anterior y el subrayado indica la propuesta. Un salto de negativo a positivo o al revés cuenta como inversión. Los pasos por cero y los datos ausentes se indican aparte.':'Struck text shows the earlier wording. Underlined text is the proposal. A step directly from negative to positive or back counts as a reversal. Zero and missing data are treated separately.'}</li>
    <li><b>${es?'Comprueba las filas.':'Check the rows.'}</b> ${es?'Con los datos públicos puedes consultar otra red. El navegador contrasta sus resultados con las tablas guardadas y el extracto de la mesa. Las dos lecturas parten de la misma fuente oficial.':'For public data you can consult another network. The browser checks its output against the saved tables and desk extract. Both readings use the same official source.'}</li>
    <li><b>${es?'Guarda una copia.':'Keep a copy.'}</b> ${es?'La mesa propone una corrección. Tú la apruebas y descargas el artículo HTML o la ficha JSON. Puedes volver a abrir ambos.':'The desk drafts a correction. Approve it to download an HTML figure or a JSON record. Reopen either later.'}</li>
   </ol>
   <p>${es?'Pulsa / para ir a la pregunta y Esc para cerrar un panel o cancelar una consulta. Al salir de esta página se pierde el trabajo sin guardar.':'Press / to focus the question and Esc to close a panel or cancel a query. Leaving the page ends the unsaved session.'}</p>
   <p class="quiet">${es?'Los pies de ejemplo se generan para esta mesa a partir de los datos. El censo conserva las ediciones históricas para su consulta. Las ediciones posteriores pueden modificar cifras anteriores.':'Example captions are generated for this desk from the data. The Census Bureau archives earlier estimates. A new vintage can revise earlier figures.'}</p>
   <a href="https://www.census.gov/data/tables/time-series/demo/popest/2020s-state-total.html" rel="noreferrer">${es?'Catálogo del U.S. Census Bureau':'U.S. Census Bureau catalog'}</a>`,'guide');
}
export function queue(s){
  const {current:c,l}=s,es=l==='es',q=editorialQueue(s.book,c);
  const rows=q.cases.map(x=>{
    const extra=x.turns.length;
    const marker=x.incomplete?pick(l,'Gaps','Huecos'):extra?extra+' '+pick(l,extra===1?'reversal':'reversals',extra===1?'inversión':'inversiones'):'';
    return `<li data-risk="${directionCase(x)?'turn':x.incomplete?'gap':'rest'}" data-place="${esc(x.series.name+' '+place(x.series,l))}">
      <button type="button" data-ref="${esc(address(x))}"${address(c)===address(x)?' aria-current="true"':''}>
        <span><b>${esc(place(x.series,l))}</b><small>${esc(tag(x,l))}${marker?' · '+marker:''}</small></span>
        <span class="route-values">${sign(x.old.delta,l)} ${icon('right',16)} ${sign(x.now.delta,l)}</span>
      </button></li>`;
  }).join('');
  return wrap(s,es?'Casos del período':'Cases in this window',`
   <p class="over">${esc(when(c,l))} · ${c.first} → ${c.last} · ${esc(unit(c,l))}</p>
   <p>${es?`Hay ${q.cases.length} series con ambas ediciones. En ${q.opposite} los extremos tienen signos opuestos. En ${q.returned} hubo un cambio y se volvió al signo inicial o al cero.`:
        `${q.cases.length} series have both editions. ${q.opposite} have opposite endpoint signs. ${q.returned} returned to the starting sign or zero after a change.`}</p>
   <div class="filter">
     <input id="findcase" type="search" maxlength="64" autocomplete="off" aria-label="${es?'Buscar caso':'Find a case'}" placeholder="${es?'Buscar caso…':'Find a case…'}">
     <label><input type="checkbox" id="onlyturn">${es?'Cambios de signo o pasos por cero':'Sign changes or steps through zero'}</label>
   </div>
   <ul class="case-list">${rows}</ul>
   <p role="status" id="search-result"></p>`,'queue');
}
export function settings(s){
  const es=s.l==='es',local=s.current.origin!=='census',on=!!s.provider;
  return wrap(s,es?'Ajustes del modelo':'AI model settings',`
   <p class="callout">${es?'La mesa combina tres lecturas. Un agente compara las ediciones, otro redacta el texto accesible y un tercero busca cambios en otras series. Folio coordina la respuesta.':'Folio coordinates three specialists. One compares editions, one describes the chart and one looks for revisions across other series.'}</p>
   <p>${es?'El modelo local clasifica preguntas en español e inglés. Los cálculos se hacen con los datos abiertos en la mesa. Para cotejar las tablas del censo, el navegador pide permiso antes de cargar la red del archivo.':'The local model classifies English and Spanish questions. Calculations use the data open on this desk. To check the Census tables, the browser asks permission before loading the archive network.'}</p>
   <p class="wire">${es?'Modelo activo':'Active model'} · <b>${on?esc(s.provider.model):'Pencil 1'}</b></p>
   ${local?`<p class="quiet">${es?'La red externa y las claves están desactivadas para los CSV locales.':'The external network and provider keys are disabled for local CSVs.'}</p>`:
    `<details id="external" open>
      <summary>${es?'Modelo externo opcional':'Optional external model'}</summary>
      <p>${es?'Solo para las tablas públicas. Al activarlo, se envían las preguntas, instrucciones de los agentes y resultados de herramientas al proveedor de tu elección. El proveedor puede cobrarte. No incluyas información privada. La clave se guarda solo en memoria hasta que la borres o cierres la página.':'Only available for public tables. Enabling it sends questions, agent instructions and tool results to your selected provider. The provider may charge you. Keep private information out. This tab holds the key in memory until you clear it or leave.'}</p>
      <form id="provider-choice" autocomplete="off" novalidate>
      <div class="fields">
        <label>${es?'Proveedor':'Provider'}<select id="router"><option value="${router}">OpenAI · ${router}</option></select></label>
        <label>${es?'Modelo':'Model'}<select id="model">${models.map(m=>option(m,m,s.provider?.model)).join('')}</select></label>
        <label>${es?'Clave de API':'API key'}<input id="credential" data-agent-check="key" type="password" autocomplete="off" spellcheck="false" minlength="12" maxlength="1024" placeholder="${on?(es?'Usar otra clave':'Replace key'):'sk-…'}"></label>
      </div>
      <div class="action-line"><button type="submit" id="connect" class="secondary" data-agent-check="key-save">${icon('check')}${es?'Usar proveedor':'Use provider'}</button>${on?small('forget','close',es?'Olvidar clave':'Forget key'):''}</div>
      </form>
     </details>`}
   <details><summary>${es?'Archivos abiertos de la red':'Public network files'}</summary>
    <p>${es?'Los enlaces abren el archivo en esta pestaña. Guarda la revisión antes de salir.':'These links leave this tab. Save your review before following them.'}</p>
    <ul>
     <li><a href="./agent-manifest.json">agent-manifest.json</a></li>
     <li><a href="./ledeturn.network.json">ledeturn.network.json</a></li>
     <li><a href="./runtime/engine.js">runtime/engine.js</a></li>
     <li><a href="./archive/?lang=${s.l}">${es?'Consultar el archivo por separado':'Use the archive on its own'}</a></li>
     <li><a href="./archive/editions.network.json">editions.network.json</a></li>
     <li><a href="./THIRD-PARTY.md">${es?'Fuentes y licencias':'Sources and licenses'}</a></li>
    </ul>
   </details>`,'network');
}
export function consent(s,p){
  const es=s.l==='es';
  const {key,first,last}=p.selection;
  const c=select(s.book,key,first,last);
  return wrap(s,es?'Cotejar con el archivo':'Check against the archive',`
    <p class="callout">${esc(place(c.series,s.l))} · ${esc(when(c,s.l))} · ${first} → ${last}</p>
    <p>${es?'Se consultarán las copias oficiales guardadas el 27 de diciembre de 2026. Para cotejarlas se pedirán tres archivos públicos una vez al destino indicado. No hay consulta en directo a census.gov.':'Check the official snapshots saved on December 27, 2026. This will request three public files once from the destination below. There is no live query to census.gov.'}</p>
    <code>${esc(p.origin)}</code>
    <p>${es?'La red de archivo se ejecuta aquí. El servidor recibe las solicitudes de archivos y los datos habituales de conexión. No se envían tu pregunta ni tu clave al archivo.':'The archive runs here. Its server sees file requests and ordinary connection information. It receives neither your question nor a provider key.'}</p>
    <p>${es?'Consulta del agente':'Agent lookup'}</p>
    <code>${esc(p.lookup)}</code>
    ${p.external?`<p class="issue">${es?'El proveedor externo activo recibirá el contenido de la red y la consulta. Puede generar costes.':'The active model provider will receive the network and query. Charges may apply.'}</p>`:''}
    <p class="quiet">${p.files.map(esc).join(' · ')}</p>
    <div class="action-line">${button('once','check',es?'Permitir una vez':'Allow once','primary')}${button('decline','close',es?'Cancelar':'Cancel')}</div>`,'permission');
}
export function draft(s,approved=false){
  const {current:c,l}=s,es=l==='es';
  let leading=es?'Revisión del pie':'Review the caption';
  if(approved)leading=es?'Copia aprobada':'Approved copy';
  return wrap(s,leading,`
   <p class="over">${esc(place(c.series,l))} · ${esc(when(c,l))} · ${es?'Copia en español':'Copy in English'}</p>
   <div class="manuscript">
     <h3>${es?'Redacción anterior':'Earlier caption'}</h3><p>${esc(caption(c,c.old,l))}</p>
     <h3>${es?'Pie propuesto':'Revised caption'}</h3><p class="new-caption">${esc(caption(c,c.now,l))}</p>
   </div>
   <p class="${c.incomplete?'issue':''}">${esc(routeSummary(c,l))}</p>
   <h3>${es?'Texto alternativo':'Alt text'}</h3>
   <p>${esc(alt(c,l))}</p>
   <details><summary>${es?'Gráfico, descripción y tabla':'Chart, description and table'}</summary>
     ${bars(c,l)}
     <p>${esc(reading(c,l))}</p>${table(c,l)}
   </details>
   <details><summary>${es?'Nota de revisión y fuentes':'Revision note and sources'}</summary>
     <p>${esc(note(c,l))}</p><p>${esc(credit(c,l))}</p>${sources(c,l)}
   </details>
   <p class="quiet">${esc(limit(c,l))}</p>
   ${approved?`<div class="action-line">
     ${button('html','save',es?'Guardar gráfico HTML':'Save HTML figure','primary')}
     ${button('json','file',es?'Guardar ficha JSON':'Save JSON record')}
   </div>
   <p class="quiet">${es?'Ambos archivos incluyen cifras y fuentes. El HTML se lee sin conexión. Conserva el original antes de editar o publicar. Desde Abrir datos puedes cotejarlo sin consultar la página publicada.':'Both files include values and sources. The HTML works offline. Keep the original before editing or publishing. Open data can check that copy. It cannot inspect a published page.'}</p>
   <div class="action-line">
    ${small('copy-caption','duplicate',es?'Copiar pie':'Copy caption')}
    ${small('copy-alt','duplicate',es?'Copiar texto alternativo':'Copy alt text')}
    ${small('copy-note','duplicate',es?'Copiar nota':'Copy note')}
   </div>`:`<div class="action-line">${button('accept','check',es?'Aprobar esta copia':'Approve this copy','primary')}
     ${small('back-desk','prev',es?'Volver a la mesa':'Back to desk')}</div>
   <p class="quiet">${es?'La aprobación solo habilita la descarga. No se publicará nada.':'Approval unlocks the downloads. Nothing will be published.'}</p>`}`,'draft');
}
