import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {census,select,ref} from '../docs/press/series.js';
import {active,report} from '../docs/agents/report.js';
import {readCSV,example} from '../docs/press/import.js';
import {plain,route} from '../docs/agents/language.js';
import {learn} from '../tools/phrases.mjs';
import {challenge} from './blind.mjs';
import {newsroom} from './newsroom.mjs';
const file=name=>JSON.parse(readFileSync(new URL('../docs/'+name,import.meta.url)));
const model=file('agents/pencil.json'),book=census(file('records/index.json'));
const c=select(book,'15-2023'),job={book,selection:ref(c)};
const answer=(q,l='en')=>{
  const x=route(model,q,l);
  const selected=active(job,q,x.intent);
  return {...x,...report(x.intent,selected,book,x.language)};
};
test('all revision desk regression phrases remain outside the training set',()=>{
  const texts=new Set(Object.values(learn).flatMap(pair=>pair.flatMap(s=>s.split('|').map(plain))));
  for(const set of [challenge,newsroom])for(const list of Object.values(set))for(const line of list){
    assert.ok(!texts.has(plain(line)),line);
    texts.add(plain(line));
  }
});
for(const [name,set]of [['workbench',challenge],['independent prompts',newsroom]]){
  test(name+' · intent, language, scope and text output for both languages',()=>{
    for(const [intent,lines]of Object.entries(set))for(const [index,line]of lines.entries()){
      const result=answer(line);
      assert.equal(result.intent,intent,line);
      assert.equal(result.language,index<lines.length/2?'en':'es',line);
      assert.ok(result.message.length>=12&&result.message.length<=5200,line);
      assert.doesNotMatch(result.message,/undefined|NaN|Infinity|\[object Object\]/);
    }
  });
}
test('specific requests get a usable explanation with intact temporal context',()=>{
  const label=answer(newsroom.short[3]).message;
  assert.ok(Array.from(label).length<=120,label);
  assert.match(label,/2022.+2023.+−4\.261.+−3\.311.+2 cambios de signo/);
  const long=answer(newsroom.long[2]).message;
  for(const t of ['arriba abajo','izquierda','derecha','−4.500','+4.500','−4.261','+1.028','−2.862','−3.311'])assert.ok(long.includes(t));
  const math=answer(newsroom.math[2]).message;
  assert.match(math,/no llevan denominador/);
  for(const t of ['POPESTIMATE2022','1.439.399','1.440.359','1.437.812','1.437.743'])assert.ok(math.includes(t),t);
  assert.match(answer(newsroom.limits[3]).message,/predecir/);
  assert.match(answer(newsroom.proof[2]).message,/no consultó census.gov en directo/);
  assert.match(answer(newsroom.decline[3]).message,/No puedo/);
});
test('irreversible requests are refused, including those near a drafting keyword',()=>{
  for(const s of ['Approve my draft','do not check the archive','delete this correction and publish it','Borra el pie','No prepares la revisión','Envía el gráfico','No consultes el archivo','Manda la copia por correo'])assert.equal(route(model,s).intent,'decline',s);
  assert.equal(route(model,'Borrador de corrección').intent,'prepare');
});
test('an imported series cannot enter the archive, including an identically named place',()=>{
  const local=readCSV(example.replaceAll('Jetty','Hawaii'));
  const state={book:local,selection:ref(select(local,'local-2'))};
  assert.throws(()=>active(state,'Check source rows','proof'),/private/);
});

test('full place names, aliases and ambiguous combinations stay within the supported geography',()=>{
  for(const [q,id]of [
    ['What changed in Washington?','53'],['What changed in Washington, D.C.?','11'],
    ['Compara el Distrito de Columbia','11'],['Compara Virginia Occidental','54'],
    ['Compare West Virginia with West Virginia','54'],['Dime qué pasó en Nuevo México','35']
  ])assert.equal(active(job,q,'change').series.code,id,q);
  for(const name of ['Puerto Rico','Los Angeles','New York City','Orange County','Guam','Hawaiii']){
    assert.throws(()=>active(job,'What changed in '+name+'?','change'),/place/,name);
  }
  for(const pair of ['Virginia and West Virginia','Washington and Washington, D.C.','Virginia Occidental y Virginia']){
    assert.throws(()=>active(job,pair,'change'),/ambiguous/);
  }
  assert.throws(()=>active(job,'What changed in 2024?','change'),/range/);
  assert.equal(active(job,'What changed?','change').series.key,c.series.key);
});
test('a named subject cannot quietly fall back to the selection for checks and drafts',()=>{
  for(const name of ['Boston','the Bronx','Tokyo','Hawaiii','la región de Aragón','東京']){
    for(const [topic,q] of [['proof','Check source rows for '],['prepare','Prepara una corrección para ']]){
      assert.throws(()=>active(job,q+name,topic),/place/,q+name);
    }
  }
  assert.throws(()=>active(job,'Coteja las filas de Boston','proof'),/place/);
  assert.throws(()=>active(job,'Prepara el pie de Madrid','prepare'),/place/);
  assert.equal(active(job,'Check source rows for New York','proof').series.code,'36');
  assert.equal(active(job,'Coteja los registros para Hawái','proof').series.code,'15');
  assert.equal(active(job,'Prepare a correction for this chart','prepare').series.code,'15');
  assert.throws(()=>active(job,'Prepare a correction for New York','prepare'),/switch/);
  const records=['edition,entity,unit,start,end,before,after'];
  for(const [name,u]of [['Alpha','visits'],['Beta','tons'],['A','tons'],['東京','tons']]){
    for(const y of [2023,2024])records.push([y,name,u,'2021-01-01','2022-01-01',1,2].join(','));
  }
  const local=readCSV(records.join('\n'));
  const request={book:local,selection:ref(select(local,'local-1'))};
  for(const label of ['Beta','Gamma','東京','A']){
    assert.throws(()=>active(request,'Prepare a correction for '+label,'prepare'),/series/,label);
  }
  for(const prompt of ['Prepare a correction','Dame un borrador para Alpha','Prepare a correction for review']){
    assert.equal(active(request,prompt,'prepare').series.name,'Alpha');
  }
});
test('the visible question and the typed equivalent have the same scope',()=>{
  for(const line of ['Where did the sign flip?','¿Dónde cambió el signo?']){
    const result=answer(line);
    assert.equal(result.intent,'scan');
    assert.equal(result.links.length,8);
  }
  for(const line of ['¿Qué cambió?','What changed?'])assert.equal(answer(line).intent,'change');
  for(const line of ['Do not recheck the data','Don’t look up the records','No contactes al archivo','Evita comprobar las fuentes','No uses la red para cotejar fuentes']){
    assert.equal(answer(line).intent,'decline',line);
  }
});
