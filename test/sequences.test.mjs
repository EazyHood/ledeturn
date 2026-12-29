import {test}from 'node:test';
import assert from 'node:assert/strict';
import * as data from '../docs/press/series.js';
import * as csv from '../docs/press/import.js';
import * as copy from '../docs/press/copy.js';
function auditCases(m,expect){
  const levels=[-3,-1,0,1,3,null];
  const cases={};let total=0,eligible=0,gaps=0,zone=0;
  function probe(values){
    const csv=m.header+'\n'+values.map((x,i)=>[1998+i,'Puerto','conteo','1987-07-01','1993-01-01',19,x===null?'':19+x].join(',')).join('\n');
    const book=m.readCSV(csv),c=m.select(book,'local-1');
    const backwards=[],steps=[];
    for(let i=1;i<values.length;i++){
      const a=values[i-1],b=values[i];
      if(a===null||b===null)continue;
      if((a<0&&b>0)||(a>0&&b<0))backwards.push(i+1998);
      if((a===0&&b!==0)||(b===0&&a!==0))steps.push(i+1998);
    }
    const sorted=[...backwards,...steps].sort();
    expect(c.turns.join()===backwards.join()&&c.shifts.join()===sorted.join(),'counts');
    expect(c.incomplete===values.includes(null),'missing');
    const start=values[0],end=values.at(-1);
    expect(c.ready===(start!==null&&end!==null),'available');
    expect(c.adjustment===(c.ready?end-start:null),'adjust');
    expect(!steps.length||m.directionCase(c),'zero');
    const tag=m.tag(c,'es'),s=m.routeSummary(c,'en');
    if(c.status==='return'&&start===0)expect(tag==='Volvió a cero'&&s.includes('zero change again'),'restored');
    if(c.ready)eligible++;
    if(c.incomplete)gaps++;
    if(steps.length)zone++;
    cases[c.status]=(cases[c.status]||0)+1;
    total++;
  }
  function more(row){
    if(row.length>=2)probe(row);
    if(row.length===5)return;
    for(const value of levels)more([...row,value]);
  }
  more([]);
  return {total,eligible,gaps,zone,cases};
}
test('enumerate all 9,324 signed sequences of two to five editions for these six levels',()=>{
  const stats=auditCases({...data,...csv,...copy},(b,m)=>assert.ok(b,m));
  assert.equal(stats.total,9324);
  assert.equal(stats.eligible,6475);
  assert.equal(stats.gaps,5424);
});
