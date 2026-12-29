// Compile the offline Edition Watch from the same first-party modules.
// Only fixed source names and our own declaration forms are supported.
// This build runs at release time. No bundler or server is needed to read it.
import {fileURLToPath}from 'node:url';
import {resolve,relative,dirname,join,sep}from 'node:path';
import {readFileSync,writeFileSync}from 'node:fs';
import {createHash}from 'node:crypto';
import assert from 'node:assert/strict';
const project=fileURLToPath(new URL('../',import.meta.url));
const press=join(project,'docs','press');
const pages=join(project,'docs');
const read=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n');
const check=process.argv[2]==='--check';
assert.deepEqual(process.argv.slice(2),check?['--check']:[]);
const inputs=[
  'series','copy','import','figure','packet','watch','revision','icons'
].map(name=>join(press,name+'.js')).concat([join(pages,'warnings.js'),join(project,'tools','watch-ui.js')]);
const outputs=[],known=new Map();
for(const [i,path] of inputs.entries()){
  let source=read(path);
  const from=relative(project,path).split(sep).join('/');
  const fields=new Set();
  source=source.replace(/^import\s*\{([^{}]+)\}\s*from\s*'([^']+)';/gm,(_,decl,id)=>{
    const dependency=known.get(resolve(dirname(path),id));
    assert.ok(dependency,from+' imports '+id);
    for(const name of decl.split(','))assert.ok(dependency.fields.has(name.trim()),name);
    return 'const {'+decl+'}=m'+dependency.i+';';
  });
  source=source.replace(/^export\s*\{(\w+)\};/gm,(_,id)=>{fields.add(id);return ''})
    .replace(/^export ((?:async )?function|const)\s+(\w+)/gm,(_,type,id)=>{fields.add(id);return type+' '+id});
  assert.ok(!/^\s*(?:export|import)\b/m.test(source),from);
  known.set(path,{fields,i});
  outputs.push(`// ${from}\nconst m${i}=(()=>{\n${source}\nreturn {${[...fields].join(',')}};})();`);
}
const data=read(join(pages,'records','index.json'));
const index=JSON.stringify(JSON.parse(data)).replaceAll('<','\\u003c');
const js="(()=>{\n'use strict';\nconst inventory="+index+";\n"+outputs.join('\n')+'\n})();';
assert.ok(!/<\/script/i.test(js));
const sum=createHash('sha256').update(js).digest('base64');
const fonts=[
  ['Public Sans','public-sans','normal','100 900'],
  ['Newsreader','newsreader','normal','200 800'],
  ['Newsreader','newsreader-italic','italic','200 800']
];
const faces=fonts.map(([name,id,style,weight])=>{
  const bytes=readFileSync(join(pages,'type',id+'.woff2')).toString('base64');
  return `@font-face{font-family:"${name}";font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${bytes}) format("woff2")}`;
}).join('\n');
const css=read(join(project,'tools','watch.css'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const notices=['LICENSE','docs/type/public-sans-ofl.txt','docs/type/newsreader-ofl.txt'].map(file=>escape(read(join(project,file)))).join('\n\n');
const page=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src data:; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-${sum}'; form-action 'none'; base-uri 'none'; object-src 'none'; connect-src 'none'">
<meta name="referrer" content="no-referrer">
<meta name="description" content="Check a batch of saved LedeTurn figures on this device. Compare the wording, trace the arithmetic and hand off an editing list.">
<title>Edition Watch · LedeTurn</title>
<link rel="icon" href="data:,">
<style>${faces}
${css}</style>
</head>
<body>
<div id="watch"><noscript><h1>Edition Watch</h1><p>Enable JavaScript for local file comparisons. Your exported figures and handoffs also work without JavaScript.</p><p lang="es">Activa JavaScript para comparar archivos locales. Los gráficos e informes exportados también se leen sin JavaScript.</p></noscript></div>
<dialog id="window" aria-labelledby="window-heading"></dialog>
<div id="live" class="sr" aria-live="polite" aria-atomic="true"></div>
<footer id="credits"><div id="credit"></div>
<details><summary id="license">Licenses</summary><pre>${notices}</pre></details></footer>
<script>${js}</script>
</body></html>
`;
assert.ok(Buffer.byteLength(page)<550000,'Inspect file growth');
const file=join(pages,'edition-watch.html');
if(check)assert.ok(readFileSync(file,'utf8')===page,'Run node tools/watch-page.mjs to refresh edition-watch.html.');
else writeFileSync(file,page);
console.log(check?'Verified':'Wrote','Edition Watch ·',Buffer.byteLength(page),'bytes ·',inputs.length,'modules.');
