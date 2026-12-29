import {empty,pick,lang,scale} from './series.js';
const names={
  '11':'Distrito de Columbia','15':'Hawái','34':'Nueva Jersey','35':'Nuevo México',
  '36':'Nueva York','37':'Carolina del Norte','38':'Dakota del Norte','39':'Ohio',
  '42':'Pensilvania','45':'Carolina del Sur','46':'Dakota del Sur','54':'Virginia Occidental',
  '22':'Luisiana','33':'Nuevo Hampshire','05':'Arkansas','25':'Massachusetts'
};
const formats={es:new Intl.NumberFormat('es-CO'),en:new Intl.NumberFormat('en-US')};
const shortDates={es:['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],
  en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']};
export function num(n,l,signed=false){
  return n===null?empty:(n<0?'−':n>0&&signed?'+':'')+formats[lang(l)].format(Math.abs(n));
}
export const sign=(n,l)=>num(n,l,true);
export const person=(n,l)=>Math.abs(n)===1?pick(l,'resident','habitante'):pick(l,'residents','habitantes');
export const unit=(c,l,n=2)=>c.origin==='census'?person(n,l):c.series.unit;
export const place=(series,l)=>l==='es'&&names[series.code]||series.name;
export function dateText(iso,l,long=false){
  const [y,m,d]=iso.split('-').map(Number);
  if(long){
    const months=pick(l,
      'January February March April May June July August September October November December',
      'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre').split(' ');
    return pick(l,`${months[m-1]} ${d}, ${y}`,`${d} de ${months[m-1]} de ${y}`);
  }
  const month=shortDates[lang(l)][m-1];
  return pick(l,`${month} ${d}, ${y}`,`${d} ${month} ${y}`);
}
export const times=(c,l)=>[dateText(c.series.start,l),dateText(c.series.end,l)];
export const when=(c,l)=>times(c,l).join(' – ');
export function span(c,l){
  const [a,b]=[c.series.start,c.series.end].map(d=>dateText(d,l,true));
  return pick(l,`from ${a} to ${b}`,`del ${a} al ${b}`);
}
export function tag(c,l){
  const tags={
    return:c.old?.delta===0?['Back to zero','Volvió a cero']:['Direction restored','Volvió al sentido inicial'],
    flip:['Direction reversed','Sentido opuesto'],
    level:['To or from zero','Cambio desde o hacia cero'],
    amount:['Amount revised','Cifra revisada'],
    interim:['Interim revision','Revisión intermedia'],
    missing:['Missing endpoint','Falta un extremo'],
    same:['Same change','Misma variación']
  };
  return pick(l,...tags[c.status]);
}
export function fragment(c,r,l){
  const who=place(c.series,l),n=r.delta;
  const v=n===null?pick(l,'is incomplete','está incompleta'):
    n===0?pick(l,'held steady','se mantuvo estable'):
    n<0?pick(l,'fell by','bajó en'):pick(l,'rose by','subió en');
  const count=n===null||n===0?'':num(Math.abs(n),l);
  if(c.origin==='census'){
    const intro=pick(l,'The population estimate for '+who,'La población estimada de '+who);
    return {intro,verb:v,count,tail:count?unit(c,l,n):''};
  }
  // Keep arbitrary units separate. Avoid inflecting a user-supplied noun.
  return {intro:who+' ('+c.series.unit+')',verb:pick(l,'net change','variación neta'),
    count:n===null?pick(l,'unavailable','sin datos'):sign(n,l),tail:''};
}
export function headline(c,r,l){
  const {intro,verb,count,tail}=fragment(c,r,l);
  return [intro+(c.origin==='desk'?' ·':''),verb,count,tail].filter(Boolean).join(' ');
}
export function caption(c,r,l){
  if(r.delta===null)return pick(l,`The ${r.year} edition lacks a value for ${place(c.series,l)}. The change cannot be calculated.`,
    `Falta una cifra para ${place(c.series,l)} en la edición ${r.year}. No se puede calcular la variación.`);
  const words=headline(c,r,l);
  return pick(l,`${words} ${span(c,l)} (${r.year} edition).`,`${words} ${span(c,l)} (edición ${r.year}).`);
}
export function difference(c,l){
  if(!c.ready)return pick(l,'Complete both endpoints before revising the caption.','Completa los dos extremos antes de revisar el pie.');
  const {adjustment:d,first:a,last:b}=c;
  if(d===0)return pick(l,`Editions ${a} and ${b} give the same net change.`,`Las ediciones ${a} y ${b} dan la misma variación neta.`);
  const delta=sign(d,l)+' '+unit(c,l,d);
  return pick(l,`The revision from ${a} to ${b} is ${delta}.`,`La revisión entre las ediciones ${a} y ${b} es de ${delta}.`);
}
function yearList(values,l){
  if(values.length<2)return values.join('');
  const and=pick(l,values.length>2?', and ':' and ',' y ');
  return values.slice(0,-1).join(', ')+and+values.at(-1);
}
export function warning(c,l){
  const list=[];
  if(c.missing.length){
    const years=yearList(c.missing,l);
    list.push(pick(l,`Missing values in ${years}.`,`Faltan datos en ${years}.`));
  }
  for(const [a,b]of c.skipped)list.push(pick(l,
    `No editions supplied between ${a} and ${b}.`,`No hay ediciones intermedias entre ${a} y ${b} en el archivo.`));
  if(list.length)list.push(pick(l,
    'Gaps are left open. Reversal counts exclude those intervals.',
    'Los huecos quedan abiertos. El recuento de inversiones excluye esos intervalos.'));
  return list.join(' ');
}
export function routeSummary(c,l,legacy=false){
  const n=c.turns.length,years=yearList(c.turns,l),changes=c.shifts.length;
  if(!c.ready)return warning(c,l);
  // An exported description may list several estimates for the same dates.
  // Name the endpoints so that the summary still makes sense out of context.
  const named=!legacy&&c.rows.length>2;
  const yearsPair=pick(l,`the ${c.first} and ${c.last} releases`,`las ediciones de ${c.first} y ${c.last}`);
  const zeroAt=c.old.delta===0?c.first:c.last;
  const lead=named&&c.opposite?pick(l,`The change has opposite signs in ${yearsPair}.`,`El cambio tiene signos opuestos en ${yearsPair}.`):
    c.opposite?pick(l,'The two editions point in opposite directions.','Las dos ediciones indican sentidos opuestos.'):
    c.returned&&c.old.delta===0?pick(l,'The last edition reports zero change again.','La última edición vuelve a indicar una variación de cero.'):
    c.returned?pick(l,'The last direction matches the first again.','La última edición recupera el sentido de la primera.'):
    named&&c.status==='level'?pick(l,`Of ${yearsPair}, only ${zeroAt} reports zero change.`,`Entre ${yearsPair}, solo la de ${zeroAt} indica un cambio de cero.`):
    c.status==='level'?pick(l,'Only one edition in the pair reports zero change.','Solo una de las dos ediciones indica una variación de cero.'):
    c.status==='interim'?pick(l,'An intermediate edition has a different value.','Hay una cifra distinta en una edición intermedia.'):
    c.status==='same'?pick(l,'All available differences match.','Todas las diferencias disponibles coinciden.'):
    named?pick(l,`The change has the same sign in ${yearsPair}.`,`El cambio tiene el mismo signo en ${yearsPair}.`):
    pick(l,'The two editions agree on direction.','Las dos ediciones coinciden en el sentido del cambio.');
  const detail=n===0?'':n===1?pick(l,`The sign reversed in ${years}.`,`El signo se invirtió en la edición ${years}.`):
    pick(l,`The sign reversed ${n} times (${years}).`,`El signo se invirtió ${n} veces (${years}).`);
  const zero=changes>n?pick(l,'A step to or from zero is counted separately.','Los pasos desde o hacia cero se cuentan por separado.'):'';
  return [lead,detail,zero,warning(c,l)].filter(Boolean).join(' ');
}
export const summary=(c,l,legacy=false)=>[routeSummary(c,l,legacy),difference(c,l)].join(' ');
export function alt(c,l){
  const name=place(c.series,l),a=sign(c.old.delta,l),b=sign(c.now.delta,l),u=unit(c,l);
  if(!c.ready)return pick(l,`${name}, ${when(c,l)}. Incomplete comparison. See the table.`,
    `${name}, ${when(c,l)}. Comparación incompleta. Consulta la tabla.`);
  const n=c.turns.length;
  const detail=c.incomplete?pick(l,' Gaps.',' Hay huecos.'):!n?'':
    n===1?pick(l,' One sign reversal.',' Un cambio de signo.'):
      pick(l,` ${n} sign reversals.`,` ${n} cambios de signo.`);
  return pick(l,`${name}, ${when(c,l)}. Change in ${u} by edition, ${a} (${c.first}) and ${b} (${c.last}).`,
    `${name}, ${when(c,l)}. Cambio en ${u} por edición, ${a} (${c.first}) y ${b} (${c.last}).`)+detail;
}
export function reading(c,l,legacy=false){
  const list=c.rows.map(r=>`${r.year} (${r.delta===null?pick(l,'missing','sin datos'):sign(r.delta,l)})`).join(', ');
  const bound=scale(c),a=sign(-bound,l),b=sign(bound,l);
  return [pick(l,`The dates stay fixed, ${when(c,l)}. Read the editions from top to bottom. The horizontal scale runs from ${a} to ${b} ${unit(c,l)}. Decreases extend left of zero and increases right.`,
    `Las fechas se mantienen fijas, ${when(c,l)}. Las ediciones se leen de arriba abajo. La escala horizontal va de ${a} a ${b} ${unit(c,l)}. Las bajas se extienden a la izquierda del cero y las subidas a la derecha.`),
    list+'.',summary(c,l,legacy)].join(' ');
}
export function stripNote(c,l){
  if(!c.ready)return warning(c,l);
  const n=c.turns.length,adj=sign(c.adjustment,l)+' '+unit(c,l,c.adjustment);
  const years=yearList(c.turns,l);
  const turns=n===0?'':pick(l,`The sign reversed in ${years}.`,`El signo cambió en ${years}.`);
  const other=c.shifts.length>n?pick(l,'A value touched zero.','Una edición marcó cero.'):'';
  const change=pick(l,`Revision from ${c.first} to ${c.last} · ${adj}.`,`Ajuste de ${c.first} a ${c.last} · ${adj}.`);
  return [turns,other,change,warning(c,l)].filter(Boolean).join(' ');
}
export function note(c,l,legacy=false){
  const parts=[pick(l,`Earlier wording based on the ${c.first} edition.`,`Redacción anterior basada en la edición ${c.first}.`),
    caption(c,c.old,l),pick(l,`Revision based on the ${c.last} edition.`,`Revisión según la edición ${c.last}.`),caption(c,c.now,l),routeSummary(c,l,legacy)];
  return parts.join(' ');
}
export function limit(c,l){
  return c.origin==='census'?pick(l,
    'Resident population estimates can be revised. The differences alone do not establish a cause, measure migration or predict future population.',
    'Las estimaciones de población residente se pueden revisar. Las diferencias por sí solas no establecen la causa, no miden la migración ni permiten predecir la población futura.'):
    pick(l,
    'This figure uses a supplied CSV. Check the units and dates with the data owner before publication. The figures alone cannot establish cause or predict a future value.',
    'Este gráfico usa un CSV aportado. Confirma las unidades y las fechas con la fuente antes de publicarlo. Las cifras por sí solas no indican la causa ni permiten predecir el futuro.');
}
export function math(r,l){
  if(r.delta===null)return pick(l,'Missing value','Falta una cifra');
  const factor=v=>v<0?'('+num(v,l)+')':num(v,l);
  return factor(r.after)+' − '+factor(r.before)+' = '+sign(r.delta,l);
}
export function sourceText(c,r,l){
  const title=c.origin==='census'?'NST-EST'+r.year+'-ALLDATA.csv · STATE '+c.series.code+' · SUMLEV 040':pick(l,'Local CSV','CSV local');
  const fields=c.origin==='census'?['POPESTIMATE'+c.series.end.slice(0,4),'POPESTIMATE'+c.series.start.slice(0,4)]:['after','before'];
  return title+' · '+pick(l,'line ','línea ')+r.line+' · '+fields.join(' − ');
}
