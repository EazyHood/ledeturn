import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync}from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath}from 'node:url';
import {header,checklist} from '../tools/check-copy.mjs';
import {readCSV,example}from '../docs/press/import.js';
import {census}from '../docs/press/series.js';
const world=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const practice=readFileSync(new URL('../guide/copy-check.tsv',import.meta.url),'utf8');
const local=readCSV(example);

test('clipboard columns and plain UTF-8 give the same four decisions without excerpts',()=>{
  const reference=checklist(practice,world);
  assert.deepEqual(reference,checklist('\ufeff'+practice.replace(/\r?\n/g,'\r\n'),world));
  assert.deepEqual(reference.summary,{total:4,countsMatch:1,review:3});
  assert.deepEqual(reference.rows.map(r=>r.pair),['opposite','agree','agree','review']);
  assert.deepEqual(reference.rows[0].alt,{status:'opposite',years:[2024]});
  assert.equal(reference.rows[2].result,'review');
  assert.equal(reference.rows[3].caption.status,'review');
  assert.doesNotMatch(JSON.stringify(reference),/Hawai|2022-07|residents|1,028|3,311|mil|cambio/);
});
test('exact source mapping by name, unit, period and target release',()=>{
  const row='en\tJetty\tvisits\t2020-10-01\t2021-10-01\t2024\tUp 10 visits.\t+10';
  const table=[header,row,row.replace('visits','units'),row.replace('2024','2025'),
    row.replace('2024','2023'),row.replace('2024','2022'),row.replace('Jetty','jetty'),
    row.replace('10-01','10-11'),row.replace('en','ES'),row+'\textra',row.replace('+10','A\u200bB'),
    row.replace('Up 10 visits.','Up 10 people.'),row.replace('+10','')].join('\n');
  const {rows}=checklist(table,local);
  assert.equal(rows[0].result,'counts-match');
  assert.equal(rows[0].intermediateGaps,true);
  assert.deepEqual(rows.slice(1,10).map(r=>r.reason),['series','edition','missing','baseline','series','series','language','columns','text']);
  assert.equal(rows[10].caption.status,'review');
  assert.equal(rows[11].alt.status,'empty');
  assert.equal(rows[11].line,13);
});
test('the same digits in MW and mW require editorial review',()=>{
  const source=readCSV('edition,entity,unit,start,end,before,after\n2022,Generator,MW,2020-05-01,2021-05-01,50,55\n2023,Generator,MW,2020-05-01,2021-05-01,50,98\n');
  const input=header+'\nen\tGenerator\tMW\t2020-05-01\t2021-05-01\t2023\tGenerator up 48 mW.\tUp 48 MW.';
  const [row]=checklist(input,source).rows;
  assert.equal(row.result,'review');
  assert.equal(row.caption.status,'review');
  assert.equal(row.alt.status,'match');
});
test('invalid headers and oversized input fail closed',()=>{
  for(const text of ['','caption\talt\n1\t2',header+'\n',header+'\n'+'t'.repeat(262144),header+'\n'+('a\n').repeat(1001)]){
    assert.throws(()=>checklist(text,world));
  }
});
test('the command distinguishes a reviewable file from an invalid input',()=>{
  const run=args=>spawnSync(process.execPath,['tools/check-copy.mjs',...args],
    {encoding:'utf8',cwd:fileURLToPath(new URL('..',import.meta.url)),windowsHide:true,timeout:25000});
  const review=run(['guide/copy-check.tsv']),invalid=run(['guide/missing-file-should-not-exist.txt']);
  assert.equal(review.status,1);
  assert.equal(JSON.parse(review.stdout).summary.review,3);
  const absent=run(['guide/copy-check.tsv','']);
  assert.equal(absent.status,2);
  assert.equal(absent.stdout,'');
  assert.equal(invalid.status,2);
  assert.equal(JSON.parse(invalid.stderr).error,'input');
  assert.ok(!invalid.stderr.includes('missing-file-should-not-exist'));
});
