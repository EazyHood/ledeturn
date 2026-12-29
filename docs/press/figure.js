import {pick,scale} from './series.js';
import {num,sign,alt,unit,sourceText,times,math}from './copy.js';
export const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
// A table alternative is always part of the output. A bar never receives a
// minimum width: single-unit revisions can be smaller than a pixel.
export {scale};
export function bars(c,l){
  const bound=scale(c);
  const rowSvg=(r)=>{
    const x=(r.delta??0)/bound*50+50;
    const start=Math.min(x,50),size=Math.abs(x-50);
    const negative=r.delta<0;
    const kind=r.delta===null?'unknown':r.delta===0?'still':negative?'loss':'gain';
    const lines=[0,25,50,75,100].map(v=>`<path class="grid${v===50?' zero':''}" d="M${v} 0V30" vector-effect="non-scaling-stroke"/>`).join('');
    const mark=r.delta===null?'<path d="M0 15H100" class="gap" vector-effect="non-scaling-stroke"/>':
      `<rect class="bar" x="${start}" width="${size}" y="8.5" height="13"/>`;
    return `<div class="strip ${kind}${r.year===c.last?' at-end':''}" data-edition="${r.year}">
      <span class="edition">${r.year}</span>
      <span class="plot"><span class="track">
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" focusable="false" aria-hidden="true">${lines}${mark}</svg>
        ${r.delta===null?'':`<svg class="point" x="0" viewBox="0 0 20 20" style="left:${x}%" focusable="false" aria-hidden="true"><circle cx="10" cy="10" r="7.3"/></svg>`}
      </span></span>
      <b>${sign(r.delta,l)}</b>
    </div>`;
  };
  const axis=(label,side)=>`<span class="edge edge-${side}">${label}</span>`;
  const en=l!=='es';
  const many=bound>=1000000;
  return `<div class="figure-plot${many?' big-values':''}" role="img" aria-label="${esc(alt(c,l))}">
    <div class="strip measure" aria-hidden="true">
      <span>${en?'Edition':'Edición'}</span>
      <span class="axis">${axis(num(-bound,l),'l')}<span>0</span>${axis(sign(bound,l),'r')}</span>
      <span>${en?'Change':'Variación'}</span>
    </div>
    <div class="plot-data" aria-hidden="true">${c.rows.map(rowSvg).join('')}</div>
  </div>`;
}
export function table(c,l){
  const en=l==='en';
  const heads=[en?'Edition':'Edición',...times(c,l),en?'Change':'Variación'];
  const field=n=>n===null?(en?'Missing':'Sin datos'):num(n,l);
  // Keep one set of values and native row and column headers. On a
  // narrow display the reader can follow a single edition down the page.
  const wide=c.rows.some(r=>[r.before,r.after,r.delta].some(v=>Math.abs(v)>99999999));
  const body=c.rows.map(r=>{
    const all=[r.year,field(r.before),field(r.after),r.delta===null?field(null):sign(r.delta,l)];
    return '<tr role="row">'+all.map((n,i)=>{
      const element=i===0?'th':'td';
      const attrs=i===0?'scope="row" role="rowheader"':'role="cell"';
      return `<${element} ${attrs}><span class="cell-key" aria-hidden="true">${heads[i]}</span><span class="cell-value">${n}</span></${element}>`;
    }).join('')+'</tr>';
  }).join('');
  return `<div class="table-window${wide?' wide-table':''}"><table class="values" role="table"><caption>${en?'Data by edition':'Datos por edición'} · ${esc(unit(c,l))}</caption>
  <thead role="rowgroup"><tr role="row">${heads.map(h=>`<th scope="col" role="columnheader">${h}</th>`).join('')}</tr></thead>
  <tbody role="rowgroup">${body}</tbody></table></div>`;
}
export function sources(c,l){
  return `<ol class="sources">${c.rows.map(r=>{
    const release=c.releases.find(y=>y.year===r.year);
    const cite=esc(sourceText(c,r,l));
    const dest=release?`<a href="${esc(release.url)}" rel="noreferrer" referrerpolicy="no-referrer">${esc(release.name)}</a>${cite.slice(release.name.length)}`:cite;
    return `<li><span>${r.year}</span> <strong>${math(r,l)}</strong>
      <small>${dest}</small></li>`;
  }).join('')}</ol>`;
}
export function credit(c,l){
  if(c.origin!=='census')return pick(l,'Source supplied by the editor. Lines include the header.','Fuente aportada por el editor. La cabecera cuenta como primera línea.');
  return pick(l,
    'U.S. Census Bureau, Population Estimates Program. Annual Estimates of the Resident Population. Calculations by LedeTurn. Line numbers count the header.',
    'U.S. Census Bureau, Population Estimates Program. Estimaciones anuales de población residente. Cálculos de LedeTurn. La cabecera cuenta como primera línea.');
}
export const figureStyles=`
.figure-plot,.sources,.values{font-variant-numeric:tabular-nums lining-nums}
.figure-plot{container-type:inline-size;margin:0;padding:0}
.strip{display:grid;grid-template-columns:4rem minmax(0,1fr) 6.1rem;align-items:center;column-gap:1.2rem;line-height:1.25}
.strip.measure{font-size:.75rem;color:var(--muted);letter-spacing:.01em;min-height:2rem;font-weight:560}
.strip.measure>span:last-child{text-align:right}
.strip .axis{position:relative;text-align:center;margin-inline:.62rem}
.edge{position:absolute}
.edge-l{left:0}.edge-r{right:0}
.strip b{text-align:right;font-weight:650;letter-spacing:-.025em}
.plot-data{display:block}
.big-values .strip{grid-template-columns:4rem minmax(0,1fr) 10.4rem;column-gap:.85rem}
.big-values .edge{display:none}
.big-values .strip b{font-size:.92rem}
.strip:not(.measure){min-height:var(--row,3.4rem);font-size:1.13rem}
.edition{font-weight:520;font-size:.96rem}
.plot{display:block;position:relative;height:100%;min-height:2.4rem}
.track{display:block;position:absolute;inset:0 .62rem}
.track>svg:not(.point){display:block;position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.point{height:1.08rem;width:1.08rem;position:absolute;top:50%;margin-left:-.54rem;transform:translateY(-50%);fill:var(--paper);stroke:currentColor;stroke-width:3.5}
.loss .plot,.loss b{color:var(--red)}.gain .plot,.gain b{color:var(--teal)}
.bar{fill:currentColor}
.grid,.gap{fill:none;stroke:var(--rule);stroke-width:1}
.zero{stroke:var(--ink);stroke-width:1.35}
.gap{stroke:var(--muted);stroke-dasharray:2 4}
.at-end .edition,.at-end b{font-weight:790}
.values{border-collapse:collapse;width:100%;font-size:.93rem}
.values td,.values th{text-align:right;border-bottom:1px solid var(--rule);padding:.73rem .38rem;overflow-wrap:anywhere}
.values th:first-child{text-align:left;padding-left:0}
.values td:last-child,.values th:last-child{padding-right:0;font-weight:700}
.values thead th{font-size:.8rem;font-weight:550;color:var(--muted)}
.values tbody tr:last-child{background:var(--wash)}
.values caption{text-align:left;line-height:1.5;margin-bottom:.75rem;font-weight:640}
.sources{padding:0;list-style:none;font-size:1rem}
.sources li{padding:.8rem 0;border-top:1px solid var(--rule);break-inside:avoid;overflow-wrap:anywhere}
.sources li span{font-weight:680;margin-right:1em}
.sources li strong{font-weight:480}
.sources small{display:block;margin-top:.35em;color:var(--muted);line-height:1.6}
.sources a{color:var(--teal);text-decoration:underline;text-underline-offset:.2em}
@container (max-width:430px){
 .strip{column-gap:.6rem;grid-template-columns:3.3rem minmax(0,1fr) 5.25rem}
 .strip.measure{font-size:.72rem}
 .strip:not(.measure){font-size:1rem}
 .edition{font-size:.86rem}
}
@container (max-width:470px){
 .big-values .strip{grid-template-columns:3.5rem minmax(0,1fr);grid-template-rows:auto auto;gap:0 .75rem;padding:.36rem 0}
 .big-values .strip .plot,.big-values .strip .axis{grid-column:1/-1;grid-row:2}
 .big-values .strip .axis{margin-top:.65rem}
 .big-values .strip{min-height:2rem}
}
@container (max-width:300px){
 .strip{column-gap:.5rem;grid-template-columns:3rem minmax(0,1fr) 5.1rem}
 .strip.measure{font-size:.65rem}.edge{display:none}
}
.table-window{container-type:inline-size}
.table-window.wide-table{container-name:wide-table}
.values .cell-value{white-space:nowrap}
@container (max-width:27rem){
 .values{--reading-stack:block;--reading-head:absolute;--reading-clip:inset(50%);--reading-line:flex;--reading-gap:.24rem;--reading-label:inline;--reading-size:1px;--reading-outline:1px solid var(--ink);--reading-pad:.32rem}
}
@container wide-table (max-width:46rem){
 .values{--reading-stack:block;--reading-head:absolute;--reading-clip:inset(50%);--reading-line:flex;--reading-gap:.24rem;--reading-label:inline;--reading-size:1px;--reading-outline:1px solid var(--ink);--reading-pad:.32rem}
}
.values{display:var(--reading-stack,table);position:relative}
.values caption{display:var(--reading-stack,table-caption)}
.values thead{position:var(--reading-head,static);clip-path:var(--reading-clip,none);height:var(--reading-size,auto);width:var(--reading-size,auto);overflow:hidden;inset-inline-start:0;top:0}
.values tbody{display:var(--reading-stack,table-row-group)}
.values tbody tr{display:var(--reading-stack,table-row);padding:0 0 var(--reading-pad,0);break-inside:avoid}
.values tbody td,.values tbody th{
 display:var(--reading-line,table-cell);align-items:baseline;justify-content:space-between;gap:.2rem .75rem;flex-wrap:wrap;
 padding:var(--reading-gap,.73rem) var(--reading-pad,.38rem);font-variant-numeric:tabular-nums
}
.values tbody th:first-child{border-top:var(--reading-outline,none);padding-inline-start:var(--reading-pad,0)}
.values tbody td:last-child{padding-inline-end:var(--reading-pad,0)}
.values .cell-key{display:var(--reading-label,none);color:var(--muted);font-size:.82rem;letter-spacing:0;text-align:left;font-weight:520}
.values .cell-value{margin-inline-start:auto}
@media(max-width:490px){
 .values td,.values th{padding-inline:.14rem}
 .values tbody{font-size:.92rem}
}
@media(forced-colors:active){
 .bar{fill:CanvasText}.point{fill:Canvas;stroke:CanvasText}.grid{stroke:GrayText}.grid.zero{stroke:CanvasText}
}
`;
