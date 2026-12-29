// A span is a pair of observation dates. A vintage is a release year.
// A correction can compare vintages, but never changes the span or unit.
export function scale(c){
  const max=Math.max(1,...c.rows.map(r=>Math.abs(r.delta??0)));
  const order=10**Math.floor(Math.log10(max));
  return Math.ceil(max/order*2)*order/2;
}

export const version = 'ledeturn/census/1';
export const empty = '—';
export const lang = v=>v==='es'?'es':'en';
export const pick=(l,en,es)=>l==='es'?es:en;
export function ensure(ok,token='invalid',row){
  if(!ok)throw Object.assign(new Error(token),{row});
}
export function exactKeys(value,keys){
  return !!value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
}
export function row(year,before,after,line){
  ensure([year,line].every(Number.isSafeInteger)&&year>=1000&&year<=9999&&line>=2,'year',line);
  for(const n of [before,after])ensure(n===null||Number.isSafeInteger(n)&&Math.abs(n)<=999999999999,'number',line);
  return {year,before,after,line,delta:before===null||after===null?null:after-before};
}
export function census(source){
  ensure(source?.format===version&&source.releases.length===5&&source.states.length===51,'source');
  for(const [i,r]of source.releases.entries()){
    const yr=2022+i;
    const file='NST-EST'+yr+'-ALLDATA.csv';
    ensure(r.year===yr&&r.name===file&&
      r.url===`https://www2.census.gov/programs-surveys/popest/datasets/2020-${yr}/state/totals/${file}`&&
      /^[0-9a-f]{64}$/.test(r.sha256)&&Number.isSafeInteger(r.bytes),'source');
  }
  const book={origin:'census',releases:source.releases,series:[]};
  const seen=new Set(),labels=new Set();
  for(const [code,name,columns] of source.states){
    ensure(/^\d\d$/.test(code)&&+code>0&&+code<=56&&/^[A-Za-z ]+$/.test(name)&&
      !seen.has(code)&&!labels.has(name)&&columns.length===5,'source');
    seen.add(code);labels.add(name);
    const slice=[];
    for(let year=2021;year<=2025;year++){
      const rows=[];
      for(const [i,levels]of columns.entries()){
        const edition=2022+i;
        if(edition<year)continue;
        ensure(levels.length===4+i&&levels[0]<=67&&
          levels.every(n=>Number.isInteger(n)&&n>=1&&n<100000000),'source');
        rows.push(row(edition,levels[year-2020],levels[year-2019],levels[0]));
      }
      slice.push({key:code+'-'+year,code,name,unit:'residents',
        start:(year-1)+'-07-01',end:year+'-07-01',rows});
    }
    book.series.push(...slice);
  }
  return book;
}
export const ends=s=>[s.rows[0].year,s.rows.at(-1).year];
export function select(book,key,first,last){
  const series=book.series.find(s=>s.key===key);
  ensure(series,'series');
  const [a,b]=ends(series);
  first??=a;last??=b;
  const rows=series.rows.filter(r=>r.year>=first&&r.year<=last);
  ensure(first<last&&rows[0]?.year===first&&rows.at(-1)?.year===last,'range');
  const old=rows[0],now=rows.at(-1);
  const missing=rows.filter(r=>r.delta===null).map(r=>r.year);
  // Never bridge missing observations or a flat release in the reversal count.
  const shifts=[],turns=[],skipped=[];
  for(const [i,r] of rows.entries()){
    if(i===0)continue;
    const prev=rows[i-1];
    if(r.year!==prev.year+1){skipped.push([prev.year,r.year]);continue}
    if(prev.delta===null||r.delta===null)continue;
    if(Math.sign(prev.delta)!==Math.sign(r.delta))shifts.push(r.year);
    if(Math.sign(prev.delta)*Math.sign(r.delta)===-1)turns.push(r.year);
  }
  const ready=old.delta!==null&&now.delta!==null;
  const adjustment=ready?now.delta-old.delta:null;
  const opposite=ready&&Math.sign(old.delta)*Math.sign(now.delta)===-1;
  const returned=ready&&Math.sign(old.delta)===Math.sign(now.delta)&&
    rows.some(r=>r.delta!==null&&Math.sign(r.delta)!==Math.sign(old.delta));
  const status=!ready?'missing':opposite?'flip':returned?'return':
    Math.sign(old.delta)!==Math.sign(now.delta)?'level':adjustment!==0?'amount':
    rows.some(r=>r.delta!==null&&r.delta!==now.delta)?'interim':'same';
  const incomplete=!!(missing.length||skipped.length);
  return {origin:book.origin,series,first,last,rows,old,now,ready,incomplete,
    missing,skipped,shifts,turns,adjustment,opposite,returned,status,
    releases:book.origin==='census'?book.releases.filter(r=>r.year>=first&&r.year<=last):[]};
}
// The queue holds the same time interval, unit and release pair throughout.
export function nearby(book,casefile){
  const {series,first,last}=casefile;
  const ranked=['return','flip','level','missing','interim','amount','same'];
  return book.series.filter(s=>s.start===series.start&&s.end===series.end&&s.unit===series.unit&&
    s.rows.some(r=>r.year===first)&&s.rows.some(r=>r.year===last))
    .map(s=>select(book,s.key,first,last)).sort((a,b)=>
       ranked.indexOf(a.status)-ranked.indexOf(b.status)||
       b.turns.length-a.turns.length||Math.abs(b.adjustment??0)-Math.abs(a.adjustment??0)||
       a.series.name.localeCompare(b.series.name,'en'));
}
export const directionCase=c=>c.opposite||c.returned||c.status==='level'||c.shifts.length>0;
export function editorialQueue(book,casefile){
  const cases=nearby(book,casefile);
  return {cases,amount:cases.filter(c=>c.ready&&c.adjustment!==0).length,
    turns:cases.filter(c=>c.turns.length>0).length,opposite:cases.filter(c=>c.opposite).length,
    returned:cases.filter(c=>c.returned).length,zeroSteps:cases.filter(c=>c.shifts.length>c.turns.length).length,
    missing:cases.filter(c=>!c.ready).length,
    incomplete:cases.filter(c=>c.incomplete).length};
}
export function ref(c){return {key:c.series.key,first:c.first,last:c.last}}
export const address=c=>c.series.key+'/'+c.first+'/'+c.last;
export function sameWindow(a,b){
  return a.name===b.name&&a.unit===b.unit&&a.start===b.start&&a.end===b.end;
}
