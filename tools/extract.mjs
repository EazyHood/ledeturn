// One fixed observation window per entry. Never subtract a value in one
// release from a level in another. No per-capita or migration estimates.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const at=name=>new URL('../docs/records/'+name,import.meta.url);
const releases=JSON.parse(readFileSync(at('checksums.json'),'utf8'));
assert.deepEqual(releases.map(r=>r.year),[2022,2023,2024,2025,2026]);
const states=new Map();
for(const {year,url,name,sha256,bytes} of releases){
  assert.equal(name,`NST-EST${year}-ALLDATA.csv`);
  assert.equal(url,`https://www2.census.gov/programs-surveys/popest/datasets/2020-${year}/state/totals/${name}`);
  const data=readFileSync(at(name));
  assert.equal(data.length,bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'),sha256);
  const lines=data.toString('utf8').replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
  assert.equal(lines.length,67);
  const fields=lines.shift().split(',');
  assert.equal(new Set(fields).size,fields.length);
  const codes=new Set();
  for(const [i,line]of lines.entries()){
    assert.ok(!line.includes('"'));
    const cells=line.split(',');
    assert.equal(cells.length,fields.length);
    const field=k=>{const j=fields.indexOf(k);assert.ok(j>=0);return cells[j]};
    if(field('SUMLEV')!=='040'||field('STATE')==='72')continue;
    const code=field('STATE'),place=field('NAME');
    assert.ok(/^\d\d$/.test(code)&&Number(code)>0&&Number(code)<=56&&!codes.has(code));
    codes.add(code);
    if(!states.has(code))states.set(code,[code,place,[]]);
    const state=states.get(code);
    assert.equal(state[1],place);
    assert.equal(state[2].length,year-2022);
    const levels=[i+2];
    for(let j=2020;j<=year;j++){
      const raw=field('POPESTIMATE'+j);
      assert.ok(/^[1-9]\d{0,7}$/.test(raw));
      levels.push(Number(raw));
      if(j>2020)assert.equal(levels.at(-1)-levels.at(-2),Number(field('NPOPCHG_'+j)));
    }
    state[2].push(levels);
  }
  assert.equal(codes.size,51);
  assert.ok(codes.has('11'));
}
const catalog={format:'ledeturn/census/1',releases,states:[...states.values()]};
const text=JSON.stringify(catalog)+'\n',file=at('index.json');
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),text);
else writeFileSync(file,text);
console.log('Verified',releases.length,'vintages x',states.size,'places,',text.length,'bytes. HI row',states.get('15')[2].map(x=>x[0]));
