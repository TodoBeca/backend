// Read-only scholarship research planner and evidence ledger; no production writes or model calls.
'use strict';
const {isDeepStrictEqual:equal}=require('node:util');
const {createHash}=require('node:crypto');
const E=require('./engine');
const {visibleText}=require('./source-reader');
const FIELDS=[
 ['fechaInicioAplicacion','dates','application opening date'],
 ['fechaFinAplicacion','dates','application deadline'],
 ['fechaInicioPrograma','dates','programme start date exact date'],
 ['duracion.duracionMinima','duration','minimum funded duration and programme duration'],
 ['duracion.duracionMaxima','duration','maximum funded duration and programme duration'],
 ['duracion.duracionUnidad','duration','duration units'],
 ['requisitos.nivelAcademicoMin','requirements','academic entry qualification'],
 ['requisitos.otros','requirements','eligibility requirements application documents'],
 ['requisitos.edadMax','requirements','age limit'],
 ['requisitos.promedioMin','requirements','minimum grades GPA scale'],
 ['requisitos.cartaRecomendacion','requirements','reference letters required'],
 ['requisitos.avalUnivProcedencia','requirements','home university endorsement'],
 ['requisitos.avalUnivDestino','requirements','host university acceptance letter'],
 ['requisitos.necesidadEconom','requirements','financial need requirement'],
 ['requisitos.idiomaCondicion','language','language requirement'],
 ['requisitos.idiomasRequeridos','language','language proficiency minimum score'],
 ['requisitos.examenesRequeridos','language','language and entrance exams'],
 ['paisPostulante','eligibility','nationality residency eligible countries'],
 ['paisDestino','eligibility','host country'],
 ['cobertura.matricula','coverage','tuition coverage partial full'],
 ['cobertura.estipendio','coverage','living allowance stipend'],
 ['cobertura.pasajes','coverage','travel flights scope'],
 ['cobertura.seguroMedico','coverage','health insurance coverage'],
 ['cobertura.alojamiento','coverage','accommodation coverage scope'],
 ['cobertura.montoMensualMin','coverage','monthly stipend amount and currency'],
 ['cobertura.montoMensualMax','coverage','monthly stipend amount and currency'],
 ['detail.tuitionPercent','coverage','tuition fee percentage'],
 ['detail.currency','coverage','currency of stipend'],
 ['detail.stipendPeriod','coverage','payment period'],
 ['detail.coverageScope','coverage','benefits limitations internship versus study'],
 ['detail.programDuration','duration','academic programme duration'],
 ['detail.fundingDuration','duration','duration of scholarship funding'],
 ['detail.applicationProcedure','requirements','application procedure official portal'],
 ['detail.mode','requirements','study mode full time part time online']
].map(([key,topic,query])=>({key,topic,query}));
const allowed=new Map(FIELDS.map(x=>[x.key,x]));
const critical=new Set(['fechaFinAplicacion','fechaInicioPrograma','duracion.duracionMinima','duracion.duracionMaxima','duracion.duracionUnidad','requisitos.otros','paisPostulante','cobertura.matricula','cobertura.estipendio']);
const statuses=['pending','stored_unverified','estimated','not_informed','review','confirmed','conflict'];
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const missing=(key,v)=>v===null||v===undefined||v===''||(Array.isArray(v)&&!v.length)||(key.startsWith('duracion.')&&v===0);
const compact=x=>String(x??'').replace(/[\r\n"]/g,' ').replace(/\s+/g,' ').trim().slice(0,180);
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function scope(record){
 if(!obj(record)||typeof record._id!=='string'||!record._id||!compact(record.nombreBeca))throw Error('Ficha sin identidad');
 // Do not carry evidence from another call, program or revision, including identical titles.
 return sha([record._id,record.nombreBeca,record.tipoBeca,record.universidadDestino,record.entidadBecaria,record.fechaFinAplicacion]);
}
function originalHost(record){try{const u=new URL(E.get(record,'informacionAdicional.sitioWeb'));return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.hostname:null;}catch{return null;}}
function readLedger(record,ledger,key){const e=ledger?.[key];return e&&e.scope===scope(record)&&statuses.includes(e.status)?e:null;}
function fieldState(record,ledger,field,today){
 const key=field.key,v=key.startsWith('detail.')?null:E.get(record,key),prior=readLedger(record,ledger,key);
 // A label is not proof: only entries with review receipts can be confirmed.
 const aged=prior&&['confirmed','not_informed'].includes(prior.status)&&(!date(prior.checkedOn)||prior.checkedOn>today||(Date.parse(today)-Date.parse(prior.checkedOn))/86400000>30);
 const keep=aged||prior?.status==='confirmed'&&!prior.receipt?.approved?null:prior;
 if(keep?.status==='confirmed'&&!missing(key,v)&&!key.startsWith('detail.')&&!equal(v,keep.value))return {key,topic:field.topic,status:'conflict',stored:v,detail:'El valor publicado y el hallazgo confirmado difieren'};
 return {key,topic:field.topic,status:keep?.status||(missing(key,v)?'pending':'stored_unverified'),stored:v,ledger:keep||null};
}
function audit(record,ledger={},today){
 if(!date(today))throw Error('Fecha de corte inválida');
 const fs=FIELDS.map(f=>fieldState(record,ledger,f,today));
 const present=fs.filter(f=>!missing(f.key,f.stored)).length;
 const confirmed=fs.filter(f=>f.status==='confirmed').length;
 return {scope:scope(record),fields:fs,storedCount:present,verifiedCount:confirmed,total:fs.length,storedPercent:Math.round(100*present/fs.length),verifiedPercent:Math.round(100*confirmed/fs.length)};
}
function plan(record,ledger={},today,{maxTopics=3}={}){
 if(!Number.isInteger(maxTopics)||maxTopics<1||maxTopics>6)throw Error('Límite inválido');
 const report=audit(record,ledger,today),title=compact(record.nombreBeca),institution=compact(record.universidadDestino),host=originalHost(record),year=date(record.fechaFinAplicacion)?record.fechaFinAplicacion.slice(0,4):'';
 const base=[title,institution,year].filter(Boolean).join(' ');
 if(date(record.fechaFinAplicacion)&&record.fechaFinAplicacion<today)return {scope:report.scope,mode:'renewal-review',queries:[{level:1,query:base+' next scholarship application call deadline',fields:['fechaFinAplicacion']}],report};
 const groups=new Map();
 for(const f of report.fields){
  if(f.status==='confirmed'||f.status==='not_informed')continue;
  const bucket=groups.get(f.topic)||{topic:f.topic,fields:[],priority:0};
  bucket.fields.push(f.key);bucket.priority+=(critical.has(f.key)?5:1)+(f.status==='pending'||f.status==='conflict'?3:0);groups.set(f.topic,bucket);
 }
 const queries=[...groups.values()].sort((a,b)=>b.priority-a.priority||a.topic.localeCompare(b.topic)).slice(0,maxTopics).flatMap(g=>{
  const terms=[...new Set(g.fields.map(k=>allowed.get(k).query))].join(' ');
  return [{level:1,topic:g.topic,fields:g.fields,query:[host?'site:'+host:'',base,terms].filter(Boolean).join(' ')},
  {level:2,topic:g.topic,fields:g.fields,query:base+' official university funding regulations '+terms},
  {level:3,topic:g.topic,fields:g.fields,query:base+' official application handbook PDF '+terms}];
 });
 return {scope:report.scope,mode:'enrichment',queries,report};
}
function planInventory(records,ledgerById,today,{limit=10}={}){
 if(!Array.isArray(records)||!Number.isInteger(limit)||limit<1||limit>100)throw Error('Inventario o límite inválido');
 const all=records.map(r=>({record:r,report:audit(r,ledgerById[r._id]||{},today)}));
 const counts={total:all.length,expired:0,unknownClosing:0,notExpired:0,missingByField:{},storedUnverifiedByField:{}};
 for(const {record,report} of all){
  if(!date(record.fechaFinAplicacion))counts.unknownClosing++;else if(record.fechaFinAplicacion<today)counts.expired++;else counts.notExpired++;
  for(const f of report.fields){if(f.status==='pending')counts.missingByField[f.key]=(counts.missingByField[f.key]||0)+1;else if(f.status==='stored_unverified')counts.storedUnverifiedByField[f.key]=(counts.storedUnverifiedByField[f.key]||0)+1;}
 }
 const ranked=all.filter(({report})=>report.fields.some(f=>!['confirmed','not_informed'].includes(f.status))).sort((a,b)=>{
  const expired=x=>date(x.record.fechaFinAplicacion)&&x.record.fechaFinAplicacion<today?1:0;
  return expired(a)-expired(b)||a.report.verifiedCount-b.report.verifiedCount||a.report.storedCount-b.report.storedCount;
 });
 return {counts,plans:ranked.slice(0,limit).map(({record})=>({id:record._id,...plan(record,ledgerById[record._id]||{},today)}))};
}
function docOk(d,record,today,approvedHosts){
 if(!obj(d)||d.scope!==scope(record)||d.role!=='primary'||!date(d.checkedOn)||d.checkedOn>today||(Date.parse(today)-Date.parse(d.checkedOn))/86400000>7||typeof d.text!=='string'||d.text.length>1_000_000)return false;
 try{const u=new URL(d.url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&approvedHosts.includes(u.hostname);}catch{return false;}
}
function shapeValue(key,value){
 if(value===null||value===undefined||missing(key,value))return false;
 if(key==='detail.tuitionPercent')return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100;
 if(key==='detail.currency')return typeof value==='string'&&/^[A-Z]{3}$/.test(value);
 if(key.startsWith('detail.'))return typeof value==='string'&&value.trim().length>0&&value.length<=1000;
 if(['fechaInicioAplicacion','fechaFinAplicacion','fechaInicioPrograma'].includes(key))return date(value);
 if(key==='duracion.duracionUnidad')return ['años','meses','semanas','días'].includes(value);
 if(key.startsWith('duracion.')||key.includes('montoMensual')||key.endsWith('edadMax')||key.endsWith('promedioMin'))return typeof value==='number'&&Number.isFinite(value)&&value>0;
 if(['paisDestino','paisPostulante','requisitos.otros','requisitos.examenesRequeridos'].includes(key))return Array.isArray(value)&&value.length>0&&value.length<=200&&value.every(x=>typeof x==='string'&&x.trim().length>0&&x.length<=1000);
 if(key==='requisitos.idiomasRequeridos')return Array.isArray(value)&&value.length>0&&value.length<=10&&value.every(x=>obj(x)&&typeof x.idioma==='string'&&x.idioma.trim()&&typeof x.nivelIdioma==='string'&&x.nivelIdioma.trim());
 if(key==='requisitos.nivelAcademicoMin')return ['Secundario','Doctorado','Grado','Maestría','Posdoctorado','Posgrado'].includes(value);
 return typeof value==='boolean';
}
async function reconcile(record,ledger,findings,documents,{today,approvedHosts=[],review}={}){
 if(!date(today)||!Array.isArray(findings)||findings.length>100||!Array.isArray(documents)||documents.length>100)throw Error('Entrada de investigación inválida');
 const keyScope=scope(record),out=structuredClone(ledger||{}), grouped=new Map();
 for(const f of findings){if(!obj(f)||!allowed.has(f.field)||f.scope!==keyScope)continue;const arr=grouped.get(f.field)||[];arr.push(f);grouped.set(f.field,arr);}
 for(const [field,arr] of grouped){
  const observations=[],attempts=new Set();
  for(const f of arr){
   if(f.kind==='no_result'&&[1,2,3].includes(f.level)&&typeof f.query==='string'&&f.query.trim()&&Array.isArray(f.sourcesReviewed)&&f.sourcesReviewed.some(url=>documents.some(d=>d.url===url&&docOk(d,record,today,approvedHosts)))){attempts.add(f.level);continue;}
   if(!shapeValue(field,f.value))continue;
   if(f.kind==='estimate'&&typeof f.reason==='string'&&f.reason.trim().length>=20){observations.push({status:'estimated',value:f.value,reason:f.reason});continue;}
   const d=documents.find(x=>x.id===f.documentId);
   if(!docOk(d,record,today,approvedHosts)||typeof f.excerpt!=='string'||f.excerpt.trim().length<12||f.excerpt.length>1000||!visibleText(d.text).includes(visibleText(f.excerpt)))continue;
   const claim={field,value:f.value,scope:keyScope,source:d.url,excerpt:f.excerpt,checkedOn:d.checkedOn};
   // A separate reviewer must assess meaning, scope, cycle and program vs funding duration.
   // The planner never trusts a candidate's own "verified" flag.
   let decision=null;if(typeof review==='function')decision=await review(structuredClone(claim),structuredClone(d));
   const receipt=decision?.approved===true&&typeof decision.reviewer==='string'&&decision.reviewer.trim()&&typeof decision.reason==='string'&&decision.reason.trim().length>=12?{approved:true,reviewer:decision.reviewer,reason:decision.reason}:null;
   observations.push({...claim,status:receipt?'confirmed':'review',receipt});
  }
  const evidenced=observations.filter(x=>['confirmed','review'].includes(x.status));
  const previous=readLedger(record,ledger,field);
  // Preserve prior evidence as a conflict rather than overwriting it silently.
  if(previous?.status==='confirmed'&&evidenced.some(x=>!equal(x.value,previous.value)))evidenced.push(previous);
  let result;
  if(evidenced.some(x=>!equal(x.value,evidenced[0].value)))result={status:'conflict',observations:evidenced};
  else if(evidenced.length)result=evidenced.find(x=>x.status==='confirmed')||evidenced[0];
  else if(previous?.status==='confirmed')result=previous;
  else if(attempts.size===3)result={status:'not_informed',attempts:[1,2,3],checkedOn:today};
  else if(observations.length)result=observations[0];
  else result={status:'pending',attempts:[...attempts],checkedOn:today};
  out[field]={...result,scope:keyScope};
 }
 // All outputs are review material. Even independently confirmed findings do not publish.
 return {scope:keyScope,ledger:out,writeAllowed:false};
}
module.exports={FIELDS,scope,audit,plan,planInventory,reconcile};
