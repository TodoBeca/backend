// Read only. A reviewed page-to-record binding is mandatory; extraction never confirms a claim.
'use strict';
const {createHash}=require('node:crypto');
const R=require('./research'),S=require('./source-reader');
const hash=x=>createHash('sha256').update(x).digest('hex');
const norm=x=>S.visibleText(x);
function registryFor(records,bindings,sources=[]){
 if(!Array.isArray(bindings)||bindings.length>10000)throw Error('Vínculos inválidos');
 const rows=new Map(records.map(r=>[r._id,r])),reg=sources.length?S.registry(sources):[];
 const byURL=new Map(reg.map(x=>[x.url,x])),ids=new Set(),bound=[];
 for(const b of bindings){
  const r=rows.get(b?.id);
  if(!r||ids.has(b.id)||b.scope!==R.scope(r)||b.reviewed!==true||typeof b.anchor!=='string'||norm(b.anchor).length<15||norm(b.anchor).length>150||typeof b.url!=='string')throw Error('Vínculo de investigación no revisado o fuera de ámbito');
  const url=new URL(b.url).href;
  const source=byURL.get(url)||S.registry([{id:'research-'+hash(url).slice(0,28),name:'Página de programa revisada',url,kind:'primary',priority:1}])[0];
  if(source.kind!=='primary')throw Error('Una fuente de descubrimiento no acredita una ficha');
  if(!byURL.has(url)){byURL.set(url,source);reg.push(source);}
  ids.add(b.id);bound.push({id:b.id,scope:b.scope,anchor:norm(b.anchor),source});
 }
 return {sources:reg.length?S.registry(reg):[],bindings:bound};
}
function availableLinks(records,sources){
 const primary=new Set(sources.filter(x=>x.kind==='primary').map(x=>new URL(x.url).hostname));
 const groups=new Map();let valid=0,registeredHost=0;
 for(const r of records){try{
  const u=new URL(r.informacionAdicional.sitioWeb);
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)continue;
  valid++;if(primary.has(u.hostname))registeredHost++;
  groups.set(u.hostname,(groups.get(u.hostname)||0)+1);
 }catch{}}
 return {valid,registeredHost,domains:groups.size,queue:[...groups].map(([host,count])=>({host,count,registered:primary.has(host)})).sort((a,b)=>Number(b.registered)-Number(a.registered)||b.count-a.count)};
}
// Narrow patterns for positive, explicit facts only. No dates inferred, no false from absence,
// no generic minimum/maximum from words like "up to", no translation of admission to funding.
function extract(text,anchor,scope,documentId){
 const at=text.toLocaleLowerCase('en').indexOf(anchor.toLocaleLowerCase('en'));
 if(at===-1)return [];
 // Limit unrelated navigation/other programme text. Still only a proposal for independent review.
 const window=text.slice(Math.max(0,at-100),Math.min(text.length,at+6000));
 const findings=[];
 const push=(field,value,excerpt)=>findings.push({scope,documentId,kind:'claim',field,value,excerpt});
 const exact=/\b(?:a monthly stipend of|monthly stipend:|monthly allowance of)\s*(EUR|USD|GBP|CAD|AUD|CHF)\s*([1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{0,6})(?![\d,.])(?=\s|[;)]|$)/gi;
 const candidates=[...window.matchAll(exact)];
 for(const m of candidates){const value=Number(m[2].replace(/,/g,''));if(value>1e6)continue;const context=window.slice(Math.max(0,m.index-65),m.index+m[0].length+65);if(/\b(?:up to|at most|maximum|min(?:imum)?|between|depending on|not eligible|not receive|no longer|may receive|from)\b/i.test(context))continue;
  push('cobertura.estipendio',true,m[0]);push('cobertura.montoMensualMin',value,m[0]);push('cobertura.montoMensualMax',value,m[0]);push('detail.currency',m[1].toUpperCase(),m[0]);push('detail.stipendPeriod','mensual',m[0]);
 }
 // Narrow requirement wording: an enrolled doctoral researcher is not a completed PhD.
 for(const m of window.matchAll(/\b(?:gives registered doctoral students|open to registered doctoral students|applicants must be enrolled in a PhD programme)\b/gi)){
  push('requisitos.otros',['Se requiere estar cursando un doctorado (integrar con los demás requisitos tras revisión).'],m[0]);
 }
 // Coverage flags only from explicit affirmative phrasing, not from generic mentions.
 for(const m of window.matchAll(/\b(?:provides a travel grant to cover the costs of travel|covers the cost of round-trip airfare)\b/gi))push('cobertura.pasajes',true,m[0]);
 // Typical duration is descriptive, never converted to an exact min/max.
 const durations=[...window.matchAll(/\btypically spend (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[1-9]\d?) consecutive (months|weeks)\b/gi)];
 const numbers=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
 for(const m of durations){const n=numbers.indexOf(m[1].toLowerCase())+1||Number(m[1]);push('detail.programDuration','Habitualmente '+n+' '+(m[2].toLowerCase()==='months'?'meses':'semanas')+' de estancia',m[0]);}
 return findings;
}
function makeBundles(bindings,snapshots,today){
 const bundles=[],diagnostics=[];
 for(const b of bindings){
  const snap=snapshots[b.source.id],excerpt=b.anchor;
  // Verify exact provenance, successful status, checksum, and freshness; do not use stale failed pages.
  if(!snap||typeof snap.text!=='string'||hash(snap.text)!==snap.hash||!S.evidenceInSnapshot(b.source,{url:b.source.url,excerpt},snap,today)){
   diagnostics.push({id:b.id,status:'pending',reason:'Sin captura reciente válida con el ancla revisada'});continue;
  }
  const documentId=snap.hash,findings=extract(snap.text,b.anchor,b.scope,documentId);
  if(!findings.length){diagnostics.push({id:b.id,status:'pending',reason:'No se hallaron patrones explícitos; requiere investigación semántica'});continue;}
  const document={id:documentId,scope:b.scope,url:b.source.url,role:'primary',checkedOn:snap.checkedAt.slice(0,10),text:snap.text};
  bundles.push({id:b.id,scope:b.scope,findings,documents:[document]});
  diagnostics.push({id:b.id,status:'review',fields:findings.length});
 }
 return {bundles,diagnostics};
}
module.exports={registryFor,availableLinks,extract,makeBundles};
