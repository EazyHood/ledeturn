import {test}from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {census,select}from '../docs/press/series.js';
import {example,header,readCSV}from '../docs/press/import.js';
import {num,sign,times}from '../docs/press/copy.js';
import {table,figureStyles}from '../docs/press/figure.js';
import {article,reopen}from '../docs/press/packet.js';
const db=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const huge=readCSV(header+'\n'+[
  '2019,West & North,polls,2014-09-15,2018-07-30,-999999999999,999999999999',
  '2020,West & North,polls,2014-09-15,2018-07-30,999999999999,-999999999999'
].join('\n'));
test('one table keeps addresses, dates, reading order and signs in either layout',()=>{
  for(const l of ['en','es']){
    for(const c of [select(db,'22-2023'),select(db,'36-2023'),select(huge,'local-1')]){
      const html=table(c,l);
      const labels=[l==='en'?'Edition':'Edición',...times(c,l),l==='en'?'Change':'Variación'];
      assert.equal((html.match(/<table\b/g)||[]).length,1);
      assert.equal((html.match(/role="rowheader"/g)||[]).length,c.rows.length);
      assert.deepEqual(Array.from(html.matchAll(/scope="col" role="columnheader">([^<]+)/g),m=>m[1]),labels);
      assert.deepEqual(Array.from(html.matchAll(/class="cell-key" aria-hidden="true">([^<]+)/g),m=>m[1]),c.rows.flatMap(()=>labels));
      assert.deepEqual(Array.from(html.matchAll(/class="cell-value">([^<]+)/g),m=>m[1]),
        c.rows.flatMap(r=>[String(r.year),num(r.before,l),num(r.after,l),sign(r.delta,l)]));
      assert.equal(html.includes('wide-table'),c.origin==='desk');
    }
  }
});
test('a single resident, an unavailable value and zero stay distinct',()=>{
  assert.match(table(select(db,'22-2023'),'es'),/class="cell-value">\+1</);
  const local=readCSV(example);
  assert.match(table(select(local,'local-1'),'en'),/class="cell-value">0</);
  for(const l of ['en','es']){
    const label=l==='es'?'Sin datos':'Missing';
    assert.equal(table(select(local,'local-2'),l).split('class="cell-value">'+label+'<').length-1,2);
  }
});
test('the editor and script-free page use the same table layout, including large signed differences',()=>{
  const c=select(huge,'local-1');
  const en=article(c,'en');
  const css=readFileSync(new URL('../docs/desk.css',import.meta.url),'utf8').replaceAll('\r\n','\n');
  assert.ok(css.includes(figureStyles.trim()));
  assert.ok(en.includes(figureStyles));
  assert.match(en,/class="cell-value">−1,999,999,999,998</);
  assert.match(en,/class="cell-value">\+1,999,999,999,998</);
  assert.equal(reopen(en,huge).casefile.adjustment,-3999999999996);
  assert.throws(()=>reopen(en.replace('class="cell-value">−','class="cell-value">+'),huge),/different/);
});
