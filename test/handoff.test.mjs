import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {census,select} from '../docs/press/series.js';
import {example,readCSV} from '../docs/press/import.js';
import {readyText} from '../docs/press/paste.js';
import {approve,compareReturn,report} from '../docs/press/handoff.js';

const db=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const c=select(db,'15-2023'),keep={caption:true,alt:false};
const original={caption:'Hawaii lost 3,311 residents.',alt:'Old clipping. Gained 1,028 residents.'};

test('approval requires the editor, and a claim from an earlier edition cannot be carried over',()=>{
  for(const invalid of [false,0,null,'true',1,{},undefined]){
    assert.throws(()=>approve(c,'en',original,keep,invalid),/approval/);
  }
  assert.throws(()=>approve(c,'en',original,{caption:true},true),/choice/);
  assert.throws(()=>approve(c,'en',original,{caption:true,alt:true},true),/keep/);
  const unchanged=approve(c,'en',original,keep,true);
  assert.equal(unchanged.caption,original.caption);
  assert.match(unchanged.alt,/Down 3,311/);
  assert.notEqual(unchanged.alt,original.alt);
  assert.throws(()=>approve(c,'en',{caption:'',alt:'Unknown.'},keep,true),/keep/);
});

test('no report until two exact returns, including when just one changes after checking',()=>{
  const approved=approve(c,'en',original,keep,true);
  for(const key of ['caption','alt']){
    for(const str of ['',' ',approved[key].replace('3,311','3,31l'),approved[key]+' ',approved[key].replace(' ','\u00a0')]){
      const back={...approved,[key]:str};
      const again=compareReturn(approved,back);
      assert.equal(again[key].same,false);
      assert.equal(again[key==='caption'?'alt':'caption'].same,true);
      assert.throws(()=>report(c,'en',{original,keep,checked:true,back}),/return/);
    }
  }
  const html=report(c,'en',{original,keep,checked:true,back:approved});
  assert.match(html,/Both pasted fields/);
  assert.ok(!html.includes('Practice copy'));
  assert.ok(report(c,'en',{original,keep,checked:true,back:approved,demo:true}).includes('Practice copy'));
  assert.ok(html.includes(original.caption)&&html.includes(approved.alt));
  assert.ok(!html.includes('Old clipping'));
  assert.ok(!/<(?:script|iframe|img|video|link|audio|form|textarea)\b|\shref=/i.test(html));
  assert.ok(html.includes("default-src 'none'"));
  for(const x of ['POPESTIMATE2023','POPESTIMATE2022','NST-EST2024','NST-EST2026'])assert.ok(html.includes(x));
});

test('private reports are text only, approval and earlier template contents never leak into a new check',()=>{
  const privateBook=readCSV(example.replaceAll('Pier 3, north','Pier 3 & Co, north'));
  const local=select(privateBook,privateBook.series.find(s=>s.name.startsWith('Pier')).key);
  const discard={caption:false,alt:false};
  for(const l of ['en','es']){
    const words={caption:'Do not repeat these words',alt:'<private quotation>'};
    const approved=approve(local,l,words,discard,true);
    assert.deepEqual(approved,readyText(local,local.now,l));
    const out=report(local,l,{original:words,keep:discard,checked:true,back:approved});
    assert.ok(!out.includes('repeat these words')&&!out.includes('private quotation'));
    assert.ok(out.includes('Pier 3 &amp; Co, north'));
    assert.ok(!out.includes('Hawaii'));
    assert.ok(!/https:|file:|127\.0\.0\.1|@gmail/i.test(out));
    assert.throws(()=>report(c,l,{original:words,keep:discard,checked:true,back:approved}),/return/);
  }
});
test('unreadable intermediate years limit the no-match finding',()=>{
  const book=readCSV(example);
  const jetty=select(book,book.series.find(s=>s.name==='Jetty').key);
  const words={caption:'+12',alt:'+10'},neither={caption:false,alt:false};
  for(const l of ['en','es']){
    const back=approve(jetty,l,words,neither,true);
    const out=report(jetty,l,{original:words,keep:neither,checked:true,back});
    assert.ok(out.includes(l==='en'?'No available change':'Ninguna variación calculable'));
    assert.ok(out.includes(l==='en'?'Some intermediate data':'Faltan datos intermedios'));
  }
});
test('a change of unit cannot be kept even after confirmation',()=>{
  const source=readCSV('edition,entity,unit,start,end,before,after\n2022,Generator,MW,2020-05-01,2021-05-01,50,55\n2023,Generator,MW,2020-05-01,2021-05-01,50,98\n');
  const desk=select(source,source.series[0].key);
  const pair={caption:'Generator up 48 mW.',alt:'Up 48 MW.'};
  assert.throws(()=>approve(desk,'en',pair,{caption:true,alt:true},true),/keep/);
});
test('plain ampersands, quotes and apostrophes survive a kept line as characters',()=>{
  const data=readCSV(example.replaceAll('Pier 3, north',"Team 'North & South' group"));
  const active=select(data,data.series.find(s=>s.name.startsWith('Team')).key);
  const words={...original,caption:"Team 'North & South' group gained 48 visits."};
  const back=approve(active,'en',words,keep,true);
  assert.equal(back.caption,words.caption);
  const out=report(active,'en',{original:words,keep,checked:true,back});
  assert.ok(out.includes('Team &#39;North &amp; South&#39; group gained 48 visits.'));
});
