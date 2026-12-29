export const published='https://raw.githubusercontent.com/EazyHood/ledeturn/main/docs/archive';
export const router='https://api.openai.com/v1';
export const models=['gpt-4.1-mini','gpt-4.1-nano'];
export const tier=['change','turns','limits','math'];
export const read=['short','long'];
export const explore=['scan','largest'];
export const prepare='Prepare a correction for review';
export const askScan='Scan all places';
export const checkSource='Check source rows';
export const destinations=['agent-manifest.json','editions.network.json','links.json'];
export function allowedPeer(base,proposed){
  if(proposed===published)return true;
  const home=new URL(base),peer=new URL(proposed);
  return home.protocol==='http:'&&home.hostname==='127.0.0.1'&&peer.hostname==='127.0.0.1'&&
    peer.port!==home.port&&/^\d{4,5}$/.test(peer.port)&&proposed===peer.origin+'/archive'&&peer.protocol==='http:';
}
