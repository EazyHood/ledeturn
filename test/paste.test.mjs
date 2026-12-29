import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {census,select} from '../docs/press/series.js';
import {example,readCSV} from '../docs/press/import.js';
import {alt} from '../docs/press/copy.js';
import {readField,comparePair,compareText,readyText,invalidCopy} from '../docs/press/paste.js';

const db=census(JSON.parse(readFileSync(new URL('../docs/records/index.json',import.meta.url))));
const c=select(db,'15-2023'),read=(text,l='en')=>readField(c,'caption',text,l);
test('practice links expose the same two claims without opening a dialog or changing other series',async()=>{
  const {practiceLead}=await import('../docs/paste-panel.js');
  for(const [l,match,older] of [['en','lost 3,311','gained 1,028'],['es','perdió 3.311','ganó 1.028']]){
    const html=practiceLead(c,l);
    assert.equal((html.match(/<mark>/g)||[]).length,2);
    for(const phrase of [match,older])assert.ok(html.includes(phrase));
    assert.match(html,/id="review-pair"/);
    assert.match(html,/id="hide-pair"/);
    assert.doesNotMatch(html,/<dialog|autofocus|<textarea/);
    assert.equal(practiceLead(select(db,'15-2023',2024,2026),l),'');
    assert.equal(practiceLead(select(db,'02-2023'),l),'');
    assert.equal(practiceLead({...c,origin:'desk'},l),'');
    assert.equal(practiceLead({...c,ready:false},l),'');
  }
});

const bilingual=[
  ['en','Hawaii lost 3,311 residents.','The state gained 1,028 residents.','gained 1,028 residents'],
  ['es','Hawái perdió 3.311 habitantes.','La población aumentó en 1.028 habitantes.','aumentó en 1.028 habitantes']
];
for(const [l,caption,other,quote] of bilingual){
  test(l+' independently locate a mismatch, its earlier release and the quote',()=>{
    const {parts,pair,target,proposal}=comparePair(c,{caption,alt:other},l);
    assert.equal(target,-3311);
    assert.equal(pair,'opposite');
    assert.deepEqual(parts.caption.years,[2026]);
    assert.deepEqual(parts.alt.years,[2024]);
    assert.equal(parts.alt.kind,'opposite');
    assert.equal(parts.caption.kind,'match');
    assert.equal(parts.alt.quote,quote);
    assert.equal(parts.alt.text.slice(parts.alt.start,parts.alt.stop),quote);
    assert.equal(comparePair(c,proposal,l).pair,'agree');
    assert.match(proposal.alt,/2026/);
    assert.notEqual(alt(c,l),proposal.alt);
    assert.equal(read(alt(c,l),l).kind,'review');
  });
  test(l+' every Census interval, edition and output field can be read back',()=>{
    let pairs=0,values=0;
    for(const s of db.series){
      for(const a of s.rows)for(const b of s.rows)if(a.year<b.year){
        const selection=select(db,s.key,a.year,b.year);pairs++;
        for(const r of selection.rows){
          const {parts,pair}=comparePair(selection,readyText(selection,r,l),l);
          assert.equal(pair,'agree');
          for(const field of Object.values(parts)){
            values++;
            assert.equal(field.value,r.delta);
            assert.equal(field.edition,r.year);
            assert.equal(field.kind,r.year===b.year?'match':'dated');
            assert.ok(field.years.includes(r.year));
            assert.equal(field.text.slice(field.start,field.stop),field.quote);
          }
        }
      }
    }
    assert.equal(pairs,1530);
    assert.equal(values,8670);
  });
}
test('compare with the selected release, even when there is a newer one',()=>{
  const prev=select(db,'15-2023',2023,2025);
  const checked=comparePair(prev,{caption:'−2,862',alt:'-3311'},'en');
  assert.equal(checked.pair,'different');
  assert.equal(checked.parts.caption.kind,'match');
  assert.deepEqual(checked.parts.alt.years,[]);
  assert.equal(checked.parts.alt.kind,'different');
});
test('an agreement can still be out of date',()=>{
  const {parts,pair}=comparePair(c,{caption:'+1028',alt:'Up by 1,028.'},'en');
  assert.equal(pair,'agree');
  assert.deepEqual(Object.values(parts).map(x=>x.kind),['opposite','opposite']);
});
test('repeated amounts and gaps cannot establish which edition was used',()=>{
  const data=readCSV(example.replace('2024,Jetty,visits,2020-10-01,2021-10-01,153,163','2024,Jetty,visits,2020-10-01,2021-10-01,153,196'));
  const jetty=select(data,data.series.find(x=>x.name==='Jetty').key);
  const current=readyText(jetty,jetty.now,'es');
  const v=comparePair(jetty,current,'es');
  assert.equal(v.target,43);
  assert.deepEqual(v.parts.alt.years,[2022,2024]);
  assert.equal(v.parts.caption.edition,2024);
  assert.equal(readField(jetty,'alt',readyText(jetty,jetty.old,'en').alt,'en').kind,'dated');
  const lighthouse=select(data,data.series.find(x=>x.name==='Light House').key);
  assert.throws(()=>comparePair(lighthouse,current,'es'));
});
test('a missing field, a stated zero and an unreadable amount are different',()=>{
  assert.equal(read(' \n\t').kind,'empty');
  assert.equal(read('no change').value,0);
  assert.equal(read('no cambió','es').value,0);
  assert.equal(read('un aumento de 1.028 habitantes','es').value,1028);
  assert.equal(read('no change, up 2').kind,'review');
  assert.equal(read('sin cambios','es').value,0);
  assert.equal(read('0').kind,'zero');
  assert.equal(read('rose by 0').value,null);
  const data=readCSV(example);
  const flat=select(data,data.series.find(x=>x.name.startsWith('Pier')).key,2022,2023);
  const x=comparePair(flat,{caption:'Held steady.',alt:'Up 2.'},'en');
  assert.equal(x.parts.caption.kind,'match');
  assert.equal(x.parts.alt.kind,'zero');
  assert.equal(x.pair,'different');
});
test('only a signed, or directionally labelled, integer is read',()=>{
  for(const x of ['down 3,311','fell by 3311.','−3311 residents','Lost 3,311 people.',
      'Population decreased by 3,311 between 2022 and 2023.',
      '2022–2023. Net change −3,311','Hawaii lost 3,311 residents from July 1, 2022 to July 1, 2023.']){
    assert.equal(read(x).value,-3311,x);
  }
  for(const x of ['-3.311','cayó en 3311','pérdida de 3.311 personas','La población de Hawái bajó en 3.311 habitantes del 1 de julio de 2022 al 1 de julio de 2023.']){
    assert.equal(read(x,'es').value,-3311,x);
  }
  for(const v of ['1,028','USD 1028','up +1028','down -3311','-1.028','up 1,28','up 1.2','Down 3 thousand',
      'lost $3,311','−33%','fell by 12.5%','-3e3','really about −3,311','down 20 to 25','1,000–3,311',
      'up 2 and fell by 3,311','loss of 8/10','will decline by 7','did not fall','never lost 3,311',
      'lost 3,311, then added 14','up 10,000,000,000,001','up 2000000000000','+0001','+2,000.00',
      'lost 3,311 between 2019 and 2020','población de Hawái','<-1>','up 1,000,000 inhabitants per cent']){
    assert.equal(read(v).kind,'review',v);
  }
  for(const v of ['bajó en 3,311','subió en 3,5','no bajó en 3311','casi 3311','-3,311','bajó 3.311 millones']){
    assert.equal(read(v,'es').kind,'review',v);
  }
});
test('out-of-scope subjects, loose estimates and ambiguous dates require review',()=>{
  for(const s of ['The state only apparently lost 3,311 residents.','Oregon lost 3,311 residents.',
      'Hawaii lost 3,311 residents. Later corrected.','Hawaii lost 3,311 people, give or take.',
      'Hawaii lost 3,311 residents per year.','A fall of 2023.','Dropped 2023.','-3311 or much more.',
      'Up 1,028 in the 2024 edition.','The change is not −3,311.']){
    assert.equal(read(s).kind,'review',s);
  }
  for(const s of ['Alaska perdió 3.311 habitantes.','Hawái perdió 3.311 personas al mes.','Cayó en 3.311, más o menos.']){
    assert.equal(read(s,'es').kind,'review',s);
  }
  for(const s of ['Hawaii lost 3,311 residents from Jul 1, 2022 to Jul 1, 2023.',
      'The population of Hawaii fell by 3,311 between 2022 and 2023.','Hawaiʻi lost 3,311 people.']){
    assert.equal(read(s).kind,'match',s);
  }
  const local=readCSV(example),active=select(local,local.series.find(q=>q.name.startsWith('Pier')).key);
  assert.equal(readField(active,'caption','Up 48 visits','en').kind,'match');
  assert.equal(readField(active,'caption','Up 48 residents','en').kind,'review');
});
test('CSV identifiers preserve case and accents, with months and explicit units in context',()=>{
  const rows=['Generator,MW','La Peña,visitas','La Pena,visitas','Road,miles'];
  const book=readCSV('edition,entity,unit,start,end,before,after\n'+rows.flatMap(x=>
    ['2022,'+x+',2020-05-01,2021-05-01,50,55','2023,'+x+',2020-05-01,2021-05-01,50,'+(x.startsWith('La Pena,')?'2':'98')]).join('\n'));
  const active=(n)=>select(book,book.series.find(x=>x.name===n).key);
  const check=(n,phrase,l='en')=>readField(active(n),'alt',phrase,l).kind;
  for(const text of ['Generator up 48 mW.','generator up 48 MW.','Up 48 mW','Up 48 MWs.',
      'Up 48 MW from May 1, 2010 to May 1, 2021.','Generator may increase by 48 MW.']){
    assert.equal(check('Generator',text),'review',text);
  }
  for(const text of ['Up 48 MW.','Generator up 48 MW.','From May 1, 2020 to May 1, 2021, Generator up 48 MW.',
      'Up 48 MW from May 1, 2020 to May 1, 2021.']){
    assert.equal(check('Generator',text),'match',text);
  }
  assert.equal(check('La Peña','La Pena subió en 48 visitas.','es'),'review');
  assert.equal(check('La Peña','La Peña subió en 48 visitas.','es'),'match');
  assert.equal(check('La Pena','La Pena subió en 48 visitas.','es'),'opposite');
  assert.equal(check('Road','Up 48 miles.'),'match');
});
test('controls, oversize text, and malformed UTF-16 stay outside the comparison',()=>{
  assert.equal(invalidCopy('x'.repeat(1600)),'');
  for(const x of ['x'.repeat(1601),'A\u202eB','C\0D','\ud800','\u200b','\ufffd']){
    assert.ok(invalidCopy(x));assert.throws(()=>read(x));
  }
});
test('the paste-back comparison keeps exact spaces, emoji, and code points',()=>{
  assert.equal(compareText('a\r\nb','a\nb').same,true);
  for(const a of ['',' ', 'AB','👁️','HAWAII','\n','x\n \u00a0','é','e\u0301','1,028','−1,028']){
    for(const b of [a,a+' ',a.slice(2),'👁','a','\n','\t','é','+1,028','-1,028']){
      if(invalidCopy(b))continue;
      const v=compareText(a,b);
      assert.equal(v.same,a===b);
      const start=[...a].slice(0,v.start).join(''),end=v.end?[...a].slice(-v.end).join(''):'';
      assert.equal(start+v.expected+end,a);
      assert.equal(start+v.seen+end,b);
    }
  }
});
