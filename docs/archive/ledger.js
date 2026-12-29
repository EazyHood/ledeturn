// Portable archive protocol. The directory is built directly from the
// historical CSVs and travels inside the peer network's data-only artifact.
export const prefix='LedeTurn archive ledger. ';
export const lead='Use only the following JSON directory, grouped by edition. Within each table the key is a two-digit state code, followed by the source line and July 1 resident counts starting in 2020. Read STATE, END and VINTAGES from the request. For every selected edition, return [edition,line,level_at_END_minus_one,level_at_END] in ascending order, as a JSON array of arrays only. No calculations or prose. DIRECTORY ';
export function query(code,end,first,last){
  const text=`STATE=${code} END=${end} VINTAGES=${first}-${last}`;
  fields(text);return text;
}
function fields(text){
  if(typeof text!=='string')throw Error('query');
  const match=/^STATE=(\d\d) END=(\d{4}) VINTAGES=(\d{4})-(\d{4})$/.exec(text);
  if(!match)throw Error('query');
  const [,code,y,a,b]=match,end=Number(y),from=Number(a),to=Number(b);
  if(end<2021||end>2025||from<Math.max(2022,end)||to>2026||from>=to)throw Error('query');
  return {code,end,from,to};
}
export function lookup(request,system){
  const {code,end,from,to}=fields(request);
  const index=system.indexOf(prefix+lead);
  if(index!==0)throw Error('ledger');
  const text=system.slice((prefix+lead).length).split(' END_DIRECTORY')[0];
  const directory=JSON.parse(text);
  const rows=[];
  for(let y=from;y<=to;y++){
    const arr=directory[y]?.[code];
    if(!Array.isArray(arr)||arr.length!==y-2018)throw Error('ledger');
    const line=arr[0],a=arr[end-2020],b=arr[end-2019];
    if(![line,a,b].every(Number.isSafeInteger)||line<2||line>67||a<=0||b<=0)throw Error('ledger');
    rows.push([y,line,a,b]);
  }
  return rows;
}
export function agenda(c){
  if(c.origin!=='census')throw Error('private');
  return query(c.series.code,c.series.end.slice(0,4),c.first,c.last);
}
export function parseReply(text){
  const rows=JSON.parse(text);
  if(!Array.isArray(rows)||rows.length<2||rows.length>5||!rows.every(r=>
      Array.isArray(r)&&r.length===4&&r.every(Number.isSafeInteger)))throw Error('ledger');
  return rows;
}
