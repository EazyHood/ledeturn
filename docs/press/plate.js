// A lossless, one-edition graphic. All glyphs and geometry are drawn from
// the source, never from pasted copy. The arrow encodes sign, not magnitude.
import {pick,ensure}from './series.js';
import {times,sign,place,unit}from './copy.js';
import {singleAlt}from './paste.js';

export const pixels=[1600,900];
export function plateWords(c,l){
  ensure(c.ready,'missing');
  const t=(a,b)=>pick(l,a,b),row=c.now;
  return {
    heading:place(c.series,l),
    change:sign(row.delta,l),direction:Math.sign(row.delta),units:unit(c,l,row.delta),
    dates:times(c,l),alt:singleAlt(c,row,l),
    subject:c.origin==='census'?t('Population change','Variación de población'):t('Net change','Variación neta'),
    credit:c.origin==='census'?'U.S. Census Bureau · Population Estimates Program':t('Source supplied by editor','Fuente aportada por el editor'),
    edition:(c.origin==='census'?t('Estimate','Estimación'):t('Edition','Edición'))+' '+row.year,
    line:(c.origin==='census'?'NST-EST'+row.year+'-ALLDATA.csv · ':'CSV · ')+t('Row ','Fila ')+row.line
  };
}
const ink='#1f211e',paper='#fbf5e7',up='#00644c',down='#b32914',flat='#304a77';
const serif='Newsreader, Georgia, serif',sans='"Public Sans", Arial, sans-serif';

function drawArrow(ctx,x,y,d,color){
  ctx.save();ctx.translate(x,y);
  if(!d){
    for(const offset of [-59,59]){ctx.fillStyle=color;ctx.fillRect(-184,offset-30,368,60)}
  }else{
    ctx.scale(1,-d);
    // Print-style hatching across the shaft, with a solid arrowhead.
    ctx.strokeStyle=color;ctx.lineWidth=57;ctx.lineJoin='miter';
    ctx.beginPath();ctx.moveTo(-184,-142);ctx.lineTo(129,171);ctx.stroke();
    ctx.save();ctx.beginPath();ctx.moveTo(-204,-122);ctx.lineTo(-164,-162);
    ctx.lineTo(34,36);ctx.lineTo(-6,76);ctx.closePath();ctx.clip();
    ctx.lineWidth=5;ctx.strokeStyle=paper;
    for(let k=0;k<18;k++){
      const z=-228+k*12;ctx.beginPath();ctx.moveTo(z,z+102);ctx.lineTo(z+80,z+22);ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(174,204);ctx.lineTo(-125,154);
    ctx.lineTo(123,-94);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
function put(ctx,items,name,value,x,y,width,size,min,family,weight,color=ink,right=false){
  ctx.font=`${weight} ${size}px ${family}`;
  const measure=()=>{
    const m=ctx.measureText(value);
    return Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight);
  };
  if(measure()>width){
    size=Math.max(min,Math.floor(size*width/measure()));
    ctx.font=`${weight} ${size}px ${family}`;
    while(measure()>width&&size>min)ctx.font=`${weight} ${--size}px ${family}`;
  }
  ensure(measure()<=width,'fit');
  ctx.textAlign=right?'right':'left';
  // A comma descends much further than a period at display sizes. Fit the
  // visible ink, including descenders, before deciding where the line sits.
  const bands={change:[360,607],heading:[191,340],first:[190,257],second:[269,338],units:[626,718]};
  const band=bands[name];
  let m=ctx.measureText(value);
  if(band){
    while(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent>band[1]-band[0]&&size>min){
      ctx.font=`${weight} ${--size}px ${family}`;
      m=ctx.measureText(value);
    }
    const ymin=band[0]+m.actualBoundingBoxAscent,ymax=band[1]-m.actualBoundingBoxDescent;
    ensure(ymin<=ymax,'fit');
    y=Math.max(ymin,Math.min(ymax,y));
  }
  const bounds=[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,
    x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent];
  ensure(bounds[0]>=38&&bounds[2]<=1562&&bounds[1]>=24&&bounds[3]<=876,'fit');
  ctx.fillStyle=color;ctx.fillText(value,x,y);
  items.push({name,size,bounds});
}
export async function paintPlate(canvas,c,l){
  const w=plateWords(c,l),[width,height]=pixels;
  const color=w.direction===0?flat:w.direction>0?up:down;
  // Wait for the local fonts. A missed face can fall back to system fonts.
  if(document.fonts?.load)await Promise.allSettled([
    document.fonts.load('550 120px Newsreader',w.heading),
    document.fonts.load('500 264px Newsreader',w.change),
    document.fonts.load('620 44px "Public Sans"',w.units)
  ]);
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:false});
  ensure(ctx,'canvas');
  ctx.textBaseline='alphabetic';
  const items=[],write=(...args)=>put(ctx,items,...args);
  ctx.fillStyle=paper;ctx.fillRect(0,0,width,height);
  ctx.fillStyle=ink;ctx.fillRect(76,62,1448,8);
  write('subject',w.subject,76,139,750,46,33,sans,630);
  write('edition',w.edition,1524,139,605,45,33,sans,590,ink,true);
  ctx.fillStyle=ink;ctx.fillRect(76,175,1448,2);
  ctx.font='565 46px '+serif;
  if(ctx.measureText(w.heading).width<=1000){
    write('heading',w.heading,76,312,1000,121,40,serif,565);
  }else{
    // Balance two lines by glyph width. Do not cut a grapheme in half.
    const parts=Array.from(new Intl.Segmenter(l).segment(w.heading),x=>x.segment);
    const splits=parts.slice(1).map((_,i)=>{
      const left=parts.slice(0,i+1).join(''),right=parts.slice(i+1).join('');
      const span=Math.max(ctx.measureText(left).width,ctx.measureText(right).width);
      return {left,right,span,penalty:span*(left.endsWith(' ')?1:1.15)};
    }).sort((a,b)=>a.penalty-b.penalty);
    ensure(splits.length,'fit');
    const {left,right,span}=splits[0],size=Math.min(68,Math.max(24,Math.floor(46*996/span)));
    write('first',left.trimEnd(),76,250,1000,size,24,serif,565);
    write('second',right.trimStart(),76,328,1000,size,24,serif,565);
  }
  write('change',w.change,65,590,988,266,77,serif,510,color);
  write('units',w.units,78,677,945,66,33,sans,560);
  drawArrow(ctx,1312,509,w.direction,color);
  ctx.fillStyle=ink;ctx.fillRect(76,738,1448,3);
  write('dates',w.dates.join(' – '),76,821,750,51,37,sans,560);
  write('credit',w.credit,1524,807,678,30,23,sans,510,ink,true);
  write('line',w.line,1524,851,670,30,23,sans,510,ink,true);
  // Refuse to export a graphic with overlapping text or an unreadable label.
  for(const a of items)for(const b of items){
    if(a===b)continue;
    const [x,y,r,bottom]=a.bounds,[x2,y2,r2,bottom2]=b.bounds;
    ensure(x>=r2+6||r<=x2-6||y>=bottom2+6||bottom<=y2-6,'fit');
  }
  const name=items.find(x=>x.name==='heading'||x.name==='second'),number=items.find(x=>x.name==='change');
  ensure(name.bounds[1]>180&&name.bounds[3]<343&&name.bounds[2]<1096&&number.bounds[0]>=38&&number.bounds[2]<1074,'fit');
  return items;
}
