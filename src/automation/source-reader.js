// Read-only source monitor; deliberately not started by the production application.
'use strict';
const https=require('node:https'),dns=require('node:dns').promises,net=require('node:net');
const {createHash}=require('node:crypto');
const AGENT='TodoBecaResearchBot';
const MAX_BYTES=1_000_000, PERIOD=6*60*60*1000;
const checksum=text=>createHash('sha256').update(text).digest('hex');
function assertUrl(url){
 const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||net.isIP(u.hostname)||u.hostname.endsWith('.')||!u.hostname.includes('.'))throw Error('URL de fuente no autorizada');return u;
}
function registry(items){
 if(!Array.isArray(items)||items.length===0||items.length>1000)throw Error('Registro inválido');
 const ids=new Set(),urls=new Set();
 return items.map(s=>{
  if(!s||typeof s.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(s.id)||ids.has(s.id)||typeof s.name!=='string'||!['primary','discovery'].includes(s.kind)||![1,2,3].includes(s.priority))throw Error('Fuente inválida o repetida');
  const u=assertUrl(s.url);if(urls.has(u.href))throw Error('URL repetida');ids.add(s.id);urls.add(u.href);
  return Object.freeze({...s,url:u.href});
 });
}
// Only allow global IPv4 destinations; reject all other address families and special networks.
function publicIPv4(ip){
 if(net.isIP(ip)!==4)return false;const [a,b,c]=ip.split('.').map(Number);
 return a>0&&a<224&&a!==10&&a!==127&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===168||b===0||b===88||b===175&&c===48))&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113);
}
async function resolvePublic(host,lookup=dns.resolve4){const ips=await lookup(host);if(!Array.isArray(ips)||!ips.length||ips.some(x=>!publicIPv4(x)))throw Error('DNS no público');return ips[0];}
async function request(url,{timeout=10000,maxBytes=MAX_BYTES,headers={}}={}){
 const u=assertUrl(url);let timer;const ip=await Promise.race([resolvePublic(u.hostname),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Tiempo de DNS excedido')),timeout);})]).finally(()=>clearTimeout(timer));
 return new Promise((resolve,reject)=>{
  let total=0,parts=[],deadline;
  const req=https.request(u,{method:'GET',agent:false,family:4,autoSelectFamily:false,servername:u.hostname,lookup:(_host,options,cb)=>options?.all?cb(null,[{address:ip,family:4}]):cb(null,ip,4),headers:{'User-Agent':AGENT,'Accept':'text/html,text/plain','Accept-Encoding':'identity',...headers}},res=>{
   if(res.headers['content-encoding']&&res.headers['content-encoding']!=='identity'){res.destroy(Error('Codificación no admitida'));return;}
   res.on('error',reject);
   res.on('data',chunk=>{total+=chunk.length;if(total>maxBytes){res.destroy(Error('Respuesta demasiado grande'));return;}parts.push(chunk);});
   res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts).toString('utf8')}));
  });
  deadline=setTimeout(()=>req.destroy(Error('Tiempo de respuesta excedido')),timeout);
  req.on('error',reject);req.on('close',()=>clearTimeout(deadline));req.end();
 });
}
// Conservative robots parser: matching more-specific agent wins; longest matching path wins.
// Unknown crawl-delay/request-rate or malformed policy is treated as requiring manual review.
function robotsAllowed(body,url){
 if(typeof body!=='string'||body.length>100000||/<(?:html|!doctype)/i.test(body))return false;
 const groups=[];let group=null,hasRule=false;
 for(const raw of body.split(/\r?\n/)){
  const line=raw.split('#')[0].trim();if(!line)continue;
  const i=line.indexOf(':');if(i<0)return false;
  const k=line.slice(0,i).trim().toLowerCase(),v=line.slice(i+1).trim();
  if(k==='user-agent'){if(!v)return false;if(!group||hasRule){group={agents:[],rules:[],special:false};groups.push(group);hasRule=false;}group.agents.push(v.toLowerCase());}
  else if(group&&['allow','disallow'].includes(k)){hasRule=true;if(v)group.rules.push({k,v});}
  else if(group&&['crawl-delay','request-rate'].includes(k)){hasRule=true;group.special=true;}
 }
 const agent=AGENT.toLowerCase();let best=0,matching=[];
 for(const g of groups){const n=Math.max(0,...g.agents.map(a=>a==='*'?1:agent.includes(a)?a.length+1:0));if(n>best){best=n;matching=[g];}else if(n&&n===best)matching.push(g);}
 if(matching.some(g=>g.special))return false;
 const u=new URL(url),target=u.pathname+u.search;let found=null;
 for(const g of matching)for(const rule of g.rules){const final=rule.v.endsWith('$'),pat=final?rule.v.slice(0,-1):rule.v;const re=new RegExp('^'+pat.split('*').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*')+(final?'$':''));if(re.test(target)){const len=pat.replace(/\*/g,'').length;if(!found||len>found.len||len===found.len&&rule.k==='allow')found={len,k:rule.k};}}
 return !found||found.k==='allow';
}
function visibleText(html){
 // Only a coarse text fingerprint and evidence matching, not a safe HTML renderer or semantic extraction.
 return String(html).replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/\s+/g,' ').trim();
}
function retryAt(headers,now){const raw=headers?.['retry-after'];let t=Number(raw);t=raw&&Number.isFinite(t)?now+Math.max(0,t)*1000:Date.parse(raw);return Number.isFinite(t)?Math.max(now+PERIOD,t):now+PERIOD;}
async function inspect(source,last,transport,now){
 const next=now+PERIOD;const robotsUrl=new URL('/robots.txt',source.url).href;
 const out={id:source.id,url:source.url,checkedAt:new Date(now).toISOString(),nextCheck:next,status:'error'};
 try{
  const robots=await transport(robotsUrl,{maxBytes:100000});
  if([429,503].includes(robots.status))return {...last,...out,status:'paused',nextCheck:retryAt(robots.headers,now),reason:'robots temporalmente indisponible'};
  if(![200,404,410].includes(robots.status)||robots.status===200&&!robotsAllowed(robots.body,source.url))return {...last,...out,status:'review',reason:'robots no permite o requiere revisión'};
  const headers={};if(last?.etag)headers['If-None-Match']=last.etag;if(last?.lastModified)headers['If-Modified-Since']=last.lastModified;
  const result=await transport(source.url,{headers,maxBytes:MAX_BYTES});
  if([429,503].includes(result.status))return {...last,...out,status:'paused',nextCheck:retryAt(result.headers,now),reason:'límite del servidor'};
  if(result.status===304&&last?.hash)return {...last,...out,status:'unchanged',reason:'HTTP 304'};
  if(result.status!==200)return {...last,...out,status:'review',reason:'HTTP '+result.status+' (no se siguen redirecciones)'};
  if(!/^text\/(?:html|plain)(?:;|$)/i.test(result.headers?.['content-type']||'')||typeof result.body!=='string'||Buffer.byteLength(result.body)>MAX_BYTES)return {...last,...out,status:'review',reason:'formato o tamaño no admitido'};
  const text=visibleText(result.body);if(text.length<80)return {...last,...out,status:'review',reason:'contenido insuficiente'};
  const hash=checksum(text),status=!last?.hash?'baseline':hash===last.hash?'unchanged':'changed';
  return {...out,status,hash,text,etag:result.headers.etag||null,lastModified:result.headers['last-modified']||null};
 }catch(e){return {...last,...out,status:'error',reason:String(e.message).slice(0,180)};}
}
async function scan(items,previous={},options={}){
 const sources=registry(items),now=options.now??Date.now(),limit=options.limit??5;
 if(!Number.isInteger(limit)||limit<1||limit>25)throw Error('Límite inválido');
 if(!options.transport&&options.enableNetwork!==true)throw Error('Red deshabilitada; requiere habilitación explícita de lectura');
 const transport=options.transport||request;
 const state=structuredClone(previous),results=[],visited=new Set();
 const due=sources.filter(s=>!state[s.id]||state[s.id].nextCheck<=now).sort((a,b)=>(state[a.id]?.nextCheck||0)-(state[b.id]?.nextCheck||0)||a.priority-b.priority);
 for(const s of due){
  if(results.length>=limit)break;
  const host=new URL(s.url).hostname;
  // one source per host per pass; host backoff also protects the other registered sources
  const same=sources.filter(x=>new URL(x.url).hostname===host).map(x=>state[x.id]).filter(Boolean);
  if(visited.has(host)||same.some(x=>x.status==='paused'&&x.nextCheck>now))continue;
  // Do not let a second source on the same host create a burst during an immediate retry.
  if(same.some(x=>Date.parse(x.checkedAt)+60000>now))continue;
  visited.add(host);
  const result=await inspect(s,state[s.id],transport,now);state[s.id]=result;results.push({id:s.id,status:result.status,reason:result.reason});
 }
 return {state,results};
}
function evidenceInSnapshot(source,evidence,snapshot,today){
 if(source.kind!=='primary'||snapshot?.url!==source.url||evidence?.url!==source.url||!['baseline','changed','unchanged'].includes(snapshot.status)||typeof snapshot.text!=='string'||checksum(snapshot.text)!==snapshot.hash||typeof evidence.excerpt!=='string'||evidence.excerpt.trim().length<15)return false;
 const at=Date.parse(snapshot.checkedAt),when=Date.parse(today);
 if(!Number.isFinite(at)||!Number.isFinite(when)||at>when+86400000||when-at>7*86400000)return false;
 return snapshot.text.includes(evidence.excerpt.replace(/\s+/g,' ').trim());
}
module.exports={registry,publicIPv4,resolvePublic,robotsAllowed,visibleText,scan,evidenceInSnapshot,PERIOD};
