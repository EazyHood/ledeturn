// Cross-check the page extract against BOTH the composed peer's reply and
// the local snapshot of the official files. Do not interpolate a missing year.
import {ensure}from '../press/series.js';
export async function digest(data){
  const hash=await crypto.subtle.digest('SHA-256',data);
  return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
export async function verify(c,peer,obtain){
  ensure(c.origin==='census'&&c.ready,'private');
  ensure(Array.isArray(peer)&&peer.length===c.rows.length&&peer.length===c.releases.length,'mismatch');
  const receipt=[];
  for(const [i,r] of c.rows.entries()){
    const release=c.releases[i];
    ensure(release.year===r.year&&release.name==='NST-EST'+r.year+'-ALLDATA.csv','source');
    const bytes=await obtain(release.name);
    ensure(bytes.byteLength===release.bytes&&await digest(bytes)===release.sha256,'source');
    const table=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trimEnd().split(/\r?\n/);
    const columns=table[0].split(',');
    const pos=name=>columns.indexOf(name);
    const matches=[];
    for(let n=1;n<table.length;n++){
      const cells=table[n].split(',');
      if(cells[pos('SUMLEV')]==='040'&&cells[pos('STATE')]===c.series.code)matches.push({line:n+1,cells});
    }
    ensure(matches.length===1,'source');
    const {line,cells}=matches[0];
    const number=key=>{const value=cells[pos(key)];ensure(/^-?\d+$/.test(value),'source');return Number(value)};
    const start=c.series.start.slice(0,4),end=c.series.end.slice(0,4);
    const before=number('POPESTIMATE'+start),after=number('POPESTIMATE'+end);
    const change=number('NPOPCHG_'+end);
    const peerRow=peer[i];
    ensure(cells[pos('NAME')]===c.series.name&&r.line===line&&r.before===before&&r.after===after&&
      after-before===change&&change===r.delta,'mismatch');
    ensure(Array.isArray(peerRow)&&peerRow.length===4&&
      [r.year,line,before,after].every((x,j)=>x===peerRow[j]),'mismatch');
    receipt.push({year:r.year,line,before,after,change});
  }
  return receipt;
}
