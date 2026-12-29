import {editorialQueue,directionCase,nearby,pick,ref,address,select,ensure}from '../press/series.js';
import {place,num,alt,reading,caption,summary,routeSummary,limit,difference,unit,sign,when,math,sourceText,warning,tag}from '../press/copy.js';
import {agenda}from '../archive/ledger.js';
// Preserve non-Latin names from a private CSV. Recognise a named series
// even when another unit or observation window keeps it out of the queue.
function words(value){
  return String(value).toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
const objectSlot=/^(?:in|for|about|en|para|sobre)$/;
// In actions that lead to permission or a draft, ask for clarification
// instead of assigning an unknown explicit subject to the current chart.
const generalTarget=new Set((
  'review approval publication export print evidence sources source archive files census chart '+
  'figure graph caption wording correction rows records release edition editions previous prior '+
  'earlier revised latest update status table data practice editor editors editing readers '+
  'reader conversion accessibility web copy draft proofreading notes screen summary online '+
  'display mail note accuracy here it this these that those me us all both my your our each its '+
  'full selected first last current original new english spanish csv json html revision archivo '+
  'archivos censo fuente fuentes linea filas tabla datos serie pie grafico grafica texto cifras '+
  'lector lectores pantalla espanol ingles edicion ediciones version versiones pagina '+
  'publicacion nota notas nueva redaccion editora editores lectora accesibilidad resumen '+
  'comparacion aqui esto este esta estos estas mi mis sus su tus cada todos ambos ambas revisar '+
  'revisarlo compartir imprimir exportar cotejar auditar verificar guardar comparar publicar '+
  'corregir origen origenes foto fotografia infografia barras titulo antiguo nuevos nuevas '+
  'impreso informe informes accesible sin actual anterior seleccionada seleccionado poblacion '+
  'population change levels workbook news site verification sets archives newspaper newsroom '+
  'report image spreadsheet'
).split(' '));
function unclearTarget(tokens,named){
  for(let i=0;i+1<tokens.length;i++){
    const attachment=/^(?:of|de|del)$/.test(tokens[i])&&
      /^(?:data|datos|rows?|figures?|files?|caption|chart|sources?|figuras?|filas?|fuentes?|registros?|pie|grafica|grafico|poblacion)$/.test(tokens[i-1]);
    if(named.has(i)||(!attachment&&!objectSlot.test(tokens[i])))continue;
    let j=i+1;
    if(named.has(j))continue;
    if(/^(the|a|an|el|la|los|las|un|una)$/.test(tokens[j]))j++;
    if(!tokens[j]||named.has(j)||/^\d+$/.test(tokens[j])||generalTarget.has(tokens[j]))continue;
    return true;
  }
  return false;
}
export function subject(book,casefile,prompt,topic='change'){
  const publicData=book.origin==='census';
  const phrase=words(prompt);
  if(!phrase)return casefile;
  const tokens=phrase.split(' ');
  const names=new Map(),unavailable=new Set();
  const add=(name,c)=>{
    const key=words(name);
    if(!key)return;
    const list=names.get(key)||new Set();
    list.add(c);names.set(key,list);
  };
  const adjacent=nearby(book,casefile);
  for(const c of adjacent){
    add(c.series.name,c);
    if(publicData)add(place(c.series,'es'),c);
    if(publicData&&c.series.code==='11'){
      for(const label of ['DC','D.C.','Washington DC','Washington D.C.','Washington Distrito de Columbia'])add(label,c);
    }
  }
  if(!publicData)for(const s of book.series){
    const key=words(s.name);
    if(!names.has(key)){unavailable.add(s);add(key,s)}
  }
  // Prefer a complete name at the same position. Keep the second mention
  // in “West Virginia and Virginia” so the desk can ask which one to use.
  const sizes=[...new Set(Array.from(names.keys(),x=>x.split(' ').length))].sort((a,b)=>b-a);
  const hits=new Set(),named=new Set();
  for(let i=0;i<tokens.length;i++){
    for(const n of sizes){
      if(i+n>tokens.length)continue;
      const found=names.get(tokens.slice(i,i+n).join(' '));
      if(!found)continue;
      // A CSV may contain a series named "A". Do not treat the article
      // in "prepare a correction" as a series selection.
      if(!publicData&&n===1&&tokens[i].length<=2&&tokens.length>1&&
         !objectSlot.test(tokens[i-1])&&!['serie','series','of','de'].includes(tokens[i-1]))continue;
      for(const c of found)hits.add(c);
      for(let j=i;j<i+n;j++)named.add(j);
      i+=n-1;break;
    }
  }
  if(hits.size>1)throw Error('ambiguous');
  if([...hits].some(c=>unavailable.has(c)))throw Error('series');
  if((topic==='proof'||topic==='prepare')&&unclearTarget(tokens,named)){
    throw Error(publicData?'place':'series');
  }
  if(publicData){
    const smaller=/\b(counties|county|township|borough|city|cities|nyc|neighbou?rhood|barrio|ciudad|municipio|condado|provincia|tax district|zip code|codigo postal)\b/;
    const outside=/\b(puerto rico|guam|samoa|marianas|virgin islands|islas virgenes|canada|colombia|mexico city)\b/;
    if(smaller.test(phrase.replace(/\b(?:moved? to the city|migrate\w* to a city)\b/g,' '))||outside.test(phrase))throw Error('place');
    // Fail closed on a direct request for an unrecognised name. Normal
    // questions about "this figure" still use the visible selection.
    if(!hits.size){
      const direct=/^(?:what changed|how much did it change|what happened|compare|show changes?|que cambio|cuanto cambio|que paso|compara|dime que cambio) (?:in |for |en |para )(.+)$/.exec(phrase);
      if(direct&&!/\b(it|here|this|both|old|new|current|middle|beginning|end|first|last|files?|rows?|chart|figure|editions?|estimates?|numbers?|releases?|population|change|changes|values?|window|years?|data|series|antes|despues|archivos?|filas?|cifras?|edicion(?:es)?|datos|poblacion|grafico|grafica|periodo|anos?|informes?|estimaciones|estimacion|lugar|aqui|esto|esta|este|versiones|[0-9]{4})\b/.test(direct[1]))throw Error('place');
    }
  }
  return hits.values().next().value??casefile;
}
export function active(job,request,topic){
  const {book,selection}=job;
  const current=select(book,selection.key,selection.first,selection.last);
  const c=['scan','largest','help','decline'].includes(topic)?current:subject(book,current,request,topic);
  if(!['help','decline','limits'].includes(topic)){
    const years=Array.from(request.matchAll(/\b\d{4}\b/g),x=>+x[0]);
    const span=[+c.series.start.slice(0,4),+c.series.end.slice(0,4)];
    const editions=[c.first,c.last];
    if(years.length===1&&!editions.includes(years[0])||
       years.length===2&&![span,editions,...(topic==='math'?[[...span].reverse()]:[])].some(a=>a[0]===years[0]&&a[1]===years[1])||years.length>2)throw Error('range');
  }
  if(topic==='proof')ensure(c.origin==='census','private');
  if(topic==='prepare'){
    ensure(c.ready,'missing');
    ensure(address(c)===address(current),'switch');
  }
  return c;
}
export function named(c,l){return place(c.series,l)+' · '+when(c,l)}
export const recommendation=(c,l)=>({reference:ref(c),label:place(c.series,l),code:c.status,change:c.adjustment});
export function report(topic,c,book,l){
  const en=l==='en',v=c.first+' → '+c.last;
  const heading=named(c,l)+' · '+v;
  const fallback=()=>({message:pick(l,
    'I can compare the selected editions, read the chart, look for reversals or prepare a draft. You decide whether to keep it. I cannot send, publish or change your source.',
    'Puedo comparar las ediciones, leer el gráfico, buscar inversiones o preparar un borrador. Tú decides si lo aceptas. No puedo enviar, publicar ni cambiar tu fuente.'),heading:pick(l,'Scope of this desk','Alcance de esta mesa'),links:[]});
  let message='',links=[];
  switch(topic){
    case 'change':message=[caption(c,c.old,l),caption(c,c.now,l),summary(c,l)].join(' ');break;
    case 'turns':message=reading(c,l);break;
    case 'limits':message=[limit(c,l),c.ready?difference(c,l):warning(c,l)].join(' ');break;
    case 'math':{
      const intro=pick(l,'The chart uses signed differences. Subtraction needs no denominator.','El gráfico muestra diferencias con signo. Se calculan por resta y no llevan denominador.');
      const key=c.origin==='census'?'POPESTIMATE'+c.series.start.slice(0,4):'before';
      const base=pick(l,`For a percentage change, divide each difference by its own starting level (${key}) and multiply by 100. A missing or zero base has no percentage here.`,
        `Para calcular un porcentaje de cambio se divide la diferencia de cada edición por su nivel inicial (${key}) y se multiplica por 100. Una base ausente o de cero no permite calcularlo.`);
      message=intro+' '+base+'\n\n'+c.rows.map(r=>r.year+' · '+math(r,l)+'\n'+sourceText(c,r,l)).join('\n\n');break;}
    case 'short':message=alt(c,l);break;
    case 'long':message=reading(c,l)+' '+limit(c,l);break;
    case 'prepare':
      ensure(c.ready,'missing');
      message=caption(c,c.now,l)+'\n\n'+routeSummary(c,l);break;
    case 'help':
      message=pick(l,
        'Change the two edition years to compare a different pair. Use Open data to choose a CSV or recheck a saved figure. Prepare correction opens a preview. After you approve, save an HTML figure or a JSON record. No project is stored in this tab after you leave. Imported values stay on this device.',
        'Elige dos años de edición para compararlos. En Abrir datos puedes cargar un CSV o verificar un gráfico guardado. Preparar corrección abre una vista previa. Tras aprobarla, guarda un gráfico HTML o la ficha JSON. Al salir se pierde la sesión. Los datos importados se quedan en tu dispositivo.');break;
    case 'proof':
      ensure(c.origin==='census','private');
      message=en?`Matched all ${c.rows.length} rows. The level pairs agree with the archive network and the original CSVs. Every difference matches NPOPCHG_${c.series.end.slice(0,4)}. These are historical files saved on December 27, 2026. The desk did not contact census.gov.`:
        `Coinciden las ${c.rows.length} filas. Los pares de cifras concuerdan con la red del archivo y los CSV originales. Cada resta coincide con NPOPCHG_${c.series.end.slice(0,4)}. Se usaron las ediciones históricas guardadas el 27 de diciembre de 2026. La mesa no consultó census.gov en directo.`;break;
    case 'scan':case 'largest':{
      const q=editorialQueue(book,c);
      const all=q.cases.filter(x=>x.ready);
      const title=when(c,l)+' · '+v+' · '+unit(c,l);
      if(topic==='scan'){
        const top=q.cases.filter(directionCase);
        links=top.map(x=>recommendation(x,l));
        message=en?`${q.cases.length} series in this window. ${q.opposite} have opposite endpoint signs. ${q.returned} returned to the starting sign or zero after a change. ${q.turns} contain a direct sign reversal in consecutive editions. ${q.incomplete} have gaps.`:
          `Hay ${q.cases.length} series en este período. En ${q.opposite} los extremos tienen signos opuestos. En ${q.returned} se volvió al signo inicial o a cero tras un cambio. Hay ${q.turns} con inversión de signo entre ediciones consecutivas y ${q.incomplete} con huecos.`;
        if(q.zeroSteps)message+=en?` Series with a step to or from zero · ${q.zeroSteps}.`:` Series con pasos desde o hacia cero · ${q.zeroSteps}.`;
        if(!links.length)message+=' '+pick(l,'No reversals to open.','No hay inversiones para abrir.');
      }else{
        const ranking=all.sort((x,y)=>Math.abs(y.adjustment)-Math.abs(x.adjustment));
        const first=ranking[0];
        if(!first)message=pick(l,'No complete pair for this ranking.','No hay ningún par completo para clasificar.');
        else{
          const tied=ranking.filter(x=>Math.abs(x.adjustment)===Math.abs(first.adjustment));
          links=ranking.slice(0,Math.max(5,tied.length)).map(x=>recommendation(x,l));
          message=(en?`Largest absolute adjustment among ${ranking.length} complete pairs. `:`Mayor ajuste en valor absoluto entre ${ranking.length} pares completos. `)+
            place(first.series,l)+' · '+sign(first.adjustment,l)+' '+unit(c,l,first.adjustment)+'.';
          if(tied.length>1)message+=en?` There is a tie among ${tied.length} series.`:` Hay un empate entre ${tied.length} series.`;
        }
      }
      return {heading:title,message,links};
    }
    default:return fallback();
  }
  if(!['help','prepare','proof'].includes(topic))links=[recommendation(c,l)];
  return {heading,message,links};
}
