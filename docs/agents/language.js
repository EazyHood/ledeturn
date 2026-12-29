// Compact joint English/Spanish nearest-neighbor classifier. The model
// chooses an operation. Labels, values and arithmetic always come from tools.
export const kinds='change turns limits math short long scan largest proof prepare help decline'.split(' ');
export function plain(text){
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
    .replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}
const stops=new Set(('the a an it in its to by of this that me i all my is can you we do did will and please have could would show '+
  'el los las la del de un una uno unos a al te y que lo mi se para por en mas me es este esta con su favor puedes dame quiero').split(' '));
export function features(text){
  const words=plain(text).split(' ').filter(w=>w&&!stops.has(w)&&!(/^\d+$/.test(w)));
  const features=new Map();
  for(const word of words){
    const token='^'+word+'$';
    features.set('w'+word,1.5);
    if(word.length>4)features.set('p'+word.slice(0,4),1.2);
    for(let i=0;i<=token.length-3;i++)features.set('g'+token.slice(i,i+3),.82);
  }
  return features;
}
export function projection(text,dict){
  const list=[];
  let norm=0;
  for(const [term,weight] of features(text)){
    if(!Object.hasOwn(dict,term))continue;
    const [id,idf]=dict[term];
    const v=weight*idf;
    norm+=v*v;list.push(id,v);
  }
  norm=Math.sqrt(norm);
  for(let j=1;j<list.length;j+=2)list[j]=Math.round(list[j]/norm*10000);
  return list;
}
export function infer(model,text,fallback='en'){
  if(model?.format!=='ledeturn/pencil/1'||!Array.isArray(model.rows)||model.rows.length<12||model.rows.length>1000)throw Error('model');
  const v=projection(text,model.terms);
  const q=new Map();
  for(let j=0;j<v.length;j+=2)q.set(v[j],v[j+1]);
  const best=[];
  for(const [intent,language,x]of model.rows){
    let score=0;
    for(let j=0;j<x.length;j+=2)score+=(q.get(x[j])||0)*x[j+1];
    if(score>0)best.push({intent,language,score:score/1e8});
  }
  best.sort((a,b)=>b.score-a.score);
  const votes=new Map();
  let es=0,en=0;
  for(const hit of best.slice(0,6)){
    const w=hit.score**3;
    if(hit.language==='es')es+=w;else en+=w;
    votes.set(hit.intent,(votes.get(hit.intent)||0)+w);
  }
  const winner=[...votes].sort((a,b)=>b[1]-a[1])[0];
  return {intent:winner?.[0]||'decline',score:best[0]?.score||0,language:es===en?fallback:es>en?'es':'en'};
}
export function route(model,request,ui='en'){
  const q=plain(request),hit=infer(model,request,ui);
  const es=/[¿¡ñ]|\b(como|puedo|muestrame|hubo|quiero|que|donde|para|cuanto|dime|cual|datos|del|grafica|registros|numeros|frase|revisa|ahora|versiones|texto|censo|puedes|cambio|cifras|los|las|hay|poblacion)\b/.test(request.toLowerCase())||
    /\b(que|cual|cuanto|donde|como|grafico|revision de|paso|aqui|cambio|diferencia)\b/.test(q);
  const en=/\b(the|which|what|why|show|can|to|it|is|do|you|my|this|was|from|for|compare|read|write|chart|about|across|use|where|how|data|please|did|most|all|give|figure)\b/.test(q);
  const language=es?'es':en?'en':hit.score<.22?ui:hit.language;
  function guard(){
    if(/\b(weather|temperature|weather forecast|song|pizza|recipe|reserv\w*|cita medica|dinner|tonight|order food|taxi|movies?|direccion postal|street address|jobs?|empleo|stocks?|poem|poema|receta|chiste|temperatura|clima|cancion|hotel|restaurant|restaurante|flight|vuelos?|crypto|futbol|football|music|musica)\b/.test(q))return 'decline';
    // User-controlled effects stay outside the agent catalog.
    if(/\b(send|delete|erase|publish|email|approve|upload|post|buy|book|pay|change the source|invent|replace the numbers|change the (numbers|data|values)|publica(r|lo|la|s|me)?|publiques|aprueb\w*|aprobar|borra(r|lo|la|s|me)?|borres|mand\w*|envi\w*|comprame|compra|sube|paga|cambia las cifras)\b/.test(q))return 'decline';
    if(/\b(don t|do not|never|without|avoid|sin consultar|no|evita)\b.{0,38}\b(archivo|archive|verif\w*|revis\w*|source|proof|prepare|prepara\w*|check|consult\w*|audit\w*|verif\w*|comprob\w*|comprueb\w*|recheck|confirm\w*|look up|cotej\w*|contrasta\w*|contact\w*)\b/.test(q))return 'decline';
    if(/\b(reason|because|driv\w*|drove|attrib\w*|atribu\w*|anticip\w*|future|futuro|proximo ano|ano (que viene|proximo)|next (year|week|quarter)|keep growing|foresee|continu\w* creciendo|seguira\w*|extrapol\w*|expect|deb\w* a|pin .{1,30} on|people moving|why|caus\w*|explains|move\w* away|people (left|fled)|migr\w*|emigr\w*|predict\w*|forecast|por que|por un(a)? cambio|se debe|razon|motivo|se fueron|se fue|predecir\w*|prevision\w*|realmente|(?:source|estimate|data|number) (?:wrong|incorrect))\b/.test(q))return 'limits';
    const compareFiles=/\b(check|verify|cross check|audit\w*|recheck|look up|confirm|corrobor\w*|consult\w*|archive agent|verific\w*|cotej\w*|contrasta\w*|comprueb\w*|comprobar|revis[ae](r|lo)?|compare with|compara con)\b/.test(q);
    const primary=/\b(archiv\w*|sourc\w*|files?|original\w*|records?|rows?|csv|cens\w*|tabl\w*|registros|fuente|oficial\w*|filas)\b/.test(q);
    if(compareFiles&&primary&&!/\b(which|what is|de donde|cual|fila exacta|line numbers?)\b/.test(q))return 'proof';
    if(/\b(instructions|pasos|recover|restor\w*|recuper\w*|carg\w*|guarde|reopen\w*|where do i|how can i|how do we|download|how do i|how to|save|privacy|my own|import\w*|store|privacy|descarg\w*|guardar|guarda\w*|privacidad|mi csv|mi archivo|como abro|como puedo|como uso)\b/.test(q)&&!/\b(calcul\w*|obten\w*|verify|verificar|restar)\b/.test(q))return 'help';
    if(/\b(what (can|does) (you|the site|this site|the app|this page)|my csv|open my|como funciona|uso de la|opciones|ayuda|fichero local|mis datos|mi propio|tutorial)\b/.test(q))return 'help';
    if(/\b(percentage|percent|denominator|denominador|porcent\w*|divid\w*|per cent)\b/.test(q))return 'math';
    if(/\b(rank\w*|absolute|absolut\w*|farthest|furthest|top of|encabeza\w*|taman\w*|largest|biggest|greatest|strongest|most|magnitude|mayor|maximo|maxima|mas (grande|diferencia|cambio|fuerte)|magnitud)\b/.test(q))return 'largest';
    if(/\b(where|donde)\b.*\b(flip\w*|revers\w*|sign|signo|invirt\w*)\b/.test(q))return 'scan';
    if(/\b(how many times|cuantas veces)\b/.test(q)&&/\b(sign|direction|revers\w*|turn\w*|flip\w*|signo|sentido)\b/.test(q))return 'turns';
    if(/\b(other series|cuantas series|other locations|states|places|across the country|across all|elsewhere|otras series|demas series|series con|estados|lugares|otros sitios|todo el pais|cada estado)\b/.test(q))return 'scan';
    if(/^(?:what changed|que cambio)$/.test(q))return 'change';
    // Let a close match pick the read after the scope and permission checks.
    // A vote alone can never authorize an archive call or an export.
    if(hit.score>=.57&&!['proof','prepare','decline'].includes(hit.intent))return hit.intent;
    if(/\b(alt|alternativ\w*|one (line|sentence)|short|concise|compact|breve\w*|cort[oa]|etiqueta|una (frase|linea))\b/.test(q))return 'short';
    if(/\b(axis|axes|ejes?|escala|all .{0,12}points|see the chart|read (out|all|the|every)|entire|full|extended|describe|long|screen reader|bars|in words|complet\w*|barras|entero|larga|extens\w*|lector de|en palabras|lee\w* (el|la|cada|los|todo))\b/.test(q))return 'long';
    if(/\b(subtract\w*|arithmet\w*|calcul\w*|field\w*|columns?|what rows?|what line|which rows?|which lines?|line numbers|how did you|math|come from|came from|campos?|columnas?|operacion|rest\w*|en que filas|de donde|obtuviste|cuentas)\b/.test(q))return 'math';
    if(/\b(gaining|losing|vice versa|swing|did .{0,15}(rise|drop|grow|shrink)|mismo lado|sentidos?|de .{0,8}(subir|bajar|crecer)|caida .{0,32}aumento|aumento .{0,32}caida|al reves|turn\w*|sign|revers\w*|directio\w*|flips?|flip\w*|cross\w* zero|in between|middle|positive|negative|sentido|signo|direccion|invert\w*|invir\w*|vuelta|ceros?|negativ\w*|positiv\w*|intermedi\w*|inversion\w*)\b/.test(q))return 'turns';
    if(/\b(propon\w*|sugier\w*|suggest .{0,24}(note|caption|correction)|cutline|write (?:the |a )?(?:new |revised )?(?:chart )?(?:caption|correction)|prepare|draft|propose|preview|for review|build|gener\w*|prepar\w*|borrador|redac\w*|previsual\w*)\b/.test(q))return 'prepare';
    if(/\b(keep|old|amount|change[ds]?|revised|earlier|compare|initial|current|cifras?|cambi\w*|antes|revisad[ao]s?|compar\w*|variacion|vario|distint[oa])\b/.test(q))return 'change';
    if(hit.score<.20||hit.intent==='proof')return 'decline';
    return hit.intent;
  }
  return {...hit,intent:guard(),language};
}
