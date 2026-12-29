// A loopback launcher for the two published sites. Never opens a browser.
// The crossed origin is intentional, even when working without Internet.
import {createServer}from 'node:http';
import {readFile}from 'node:fs/promises';
import {fileURLToPath}from 'node:url';
import {extname,resolve}from 'node:path';
import {published}from '../docs/agents/config.js';
const root=new URL('../docs/',import.meta.url);
const types={'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.html':'text/html',
  '.json':'application/json','.md':'text/plain','.txt':'text/plain','.csv':'text/csv',
  '.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon'};
const origin='http://127.0.0.1';
const listen=server=>new Promise((ok,no)=>{
  server.once('error',no);
  server.listen(0,'127.0.0.1',()=>{server.removeListener('error',no);ok(origin+':'+server.address().port)});
});
const close=server=>new Promise(done=>{server.close(()=>done());server.closeAllConnections()});
function handler(peer){
  return async (req,res)=>{
    const end=(status,text='')=>{res.writeHead(status,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end(text)};
    try{
      if(!['GET','HEAD','OPTIONS'].includes(req.method))return end(405);
      if(req.headers.host!=='127.0.0.1:'+req.socket.localPort)return end(400);
      const raw=req.url.split('?')[0];
      if(!/^\/[a-z0-9_.\/-]*$/i.test(raw)||raw.includes('..')||raw.includes('//')||raw.includes('/.'))return end(404);
      const path=raw.slice(1)+(raw.endsWith('/')?'index.html':'');
      const type=types[extname(path)];
      if(!type)return end(404);
      const cors=(path.endsWith('.json')||path.includes('/bridge/')||path.startsWith('bridge/'));
      if(cors){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, HEAD, OPTIONS')}
      if(req.method==='OPTIONS')return end(204);
      let data=await readFile(new URL(path,root));
      if(peer&&['agent-manifest.json','ledeturn.network.json'].includes(path)){
        data=Buffer.from(data.toString('utf8').replaceAll(published,peer+'/archive').replaceAll(new URL(published).origin,peer));
      }
      const hdr={'Content-Type':type+(type.startsWith('text/')||type==='application/json'?'; charset=utf-8':''),
        'Content-Length':data.length,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store'};
      res.writeHead(200,hdr);res.end(req.method==='HEAD'?undefined:data);
    }catch{end(404,'Unavailable')}
  };
}
export async function start(){
  const archive=createServer(handler(null)),secondary=await listen(archive);
  const desk=createServer(handler(secondary));
  let url;
  try{url=await listen(desk)}catch(err){await close(archive);throw err}
  return {url,secondary,stop:async()=>{await close(desk);await close(archive)}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const service=await start();
  console.log('LedeTurn '+service.url+'/?lang=es');
  console.log('Archive '+service.secondary+'/archive/');
  console.log('Pega la primera URL en una sola pestana. Para terminar, escribe q y pulsa Enter.');
  let closing=false;
  const finish=async()=>{
    if(closing)return;
    closing=true;
    process.stdin.pause();await service.stop();console.log('Cerrado.');process.exitCode=0;
  };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data',s=>{if(s.trim().toLowerCase()==='q')finish()});
  process.stdin.on('end',finish);
  process.on('SIGINT',finish);
  process.on('SIGTERM',finish);
}
