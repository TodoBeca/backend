// TodoBeca integrated staging pipeline: PRIVATE LOCAL files only; no production adapter.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const R=require('./research'),T=require('./tentative-start'),D=require('./difficulty'),S=require('./source-cycle');
const SOURCES=require('./sources.json');
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const clone=structuredClone;
function readJSON(file,limit=30_000_000){const st=fs.statSync(file);if(!st.isFile()||st.size>limit)throw Error('Archivo de entrada inválido');return JSON.parse(fs.readFileSync(file,'utf8'));}
function atomic(file,data){const temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(temp,file);}
function initial(){return {mode:'read-only-staging',ledgers:{},lastPlanned:{},round:0,history:[]};}
function validateInventory(rows){if(!Array.isArray(rows)||rows.length>10000)throw Error('Inventario inválido');const seen=new Set();for(const r of rows){if(!obj(r)||typeof r._id!=='string'||!r._id||seen.has(r._id)||typeof r.nombreBeca!=='string'||!r.nombreBeca.trim())throw Error('Identidad inválida o repetida en inventario');seen.add(r._id);}return rows;}
function validateState(s){if(!obj(s)||s.mode!=='read-only-staging'||!obj(s.ledgers)||!obj(s.lastPlanned)||!Array.isArray(s.history)||!Number.isInteger(s.round)||s.round<0)throw Error('Estado no admitido');return s;}
function reportBase(rows,ledgers,today){const x=R.planInventory(rows,ledgers,today,{limit:1});const status={pending:0,stored_unverified:0,estimated:0,not_informed:0,review:0,confirmed:0,conflict:0};let recordsWithConfirmed=0;
 for(const r of rows){const a=R.audit(r,Object.hasOwn(ledgers,r._id)?ledgers[r._id]:{},today);if(a.verifiedCount)recordsWithConfirmed++;for(const f of a.fields)status[f.status]=(status[f.status]||0)+1;}
 return {inventory:x.counts,fields:status,recordsWithConfirmed};}
function safeMap(source,keys){return Object.fromEntries(keys.filter(k=>Object.hasOwn(source,k)).map(k=>[k,source[k]]));}
async function runCycle({dir,records,today,bundles=[],candidates=[],sources=SOURCES,approvedHosts=[],scanSources=false,enableNetwork=false,transport,review,limit=5,now=Date.now()}={}){
 if(!dir||!date(today)||!Number.isInteger(limit)||limit<1||limit>25||!Array.isArray(bundles)||bundles.length>25||!Array.isArray(candidates)||candidates.length>25||!Array.isArray(approvedHosts))throw Error('Parámetros inválidos');
 const rows=validateInventory(clone(records)),map=new Map(rows.map(r=>[r._id,r]));
 // Reject dangerous keys before storing them on a JSON object.
 if(rows.some(r=>['__proto__','constructor','prototype'].includes(r._id)))throw Error('ID reservado');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});const file=path.join(dir,'pipeline-state.json'),lock=path.join(dir,'pipeline.lock'),fd=fs.openSync(lock,'wx',0o600);
 try{
  const s=validateState(fs.existsSync(file)?readJSON(file):initial()),ids=rows.map(r=>r._id);
  s.ledgers=safeMap(s.ledgers,ids);s.lastPlanned=safeMap(s.lastPlanned,ids);
  const byId=new Set(),reviews=[];
  // Each bundle is a proposed research result, not a trusted approval.
  for(const b of bundles){
   if(!obj(b)||!map.has(b.id)||byId.has(b.id))throw Error('Lote de investigación con ID desconocido o repetido');
   const r=map.get(b.id);if(b.scope!==R.scope(r))throw Error('Identidad/ciclo no coincide: '+b.id);byId.add(b.id);
   const prior=Object.hasOwn(s.ledgers,b.id)?s.ledgers[b.id]:{};
   const findings=Array.isArray(b.findings)?clone(b.findings):[],documents=Array.isArray(b.documents)?clone(b.documents):[];
   // Calendars and rubric are untrusted inputs; explicit approvedHosts and separately
   // reviewed metadata are required by their modules. They remain proposals.
   let tentative=null,difficulty=null;
   if(Array.isArray(b.calendars)){tentative=T.propose(r,b.calendars,{today,approvedHosts,programException:b.programException===true});if(tentative.finding) findings.push(tentative.finding);}
   if(obj(b.difficulty))difficulty=D.assess(b.difficulty,{today,scope:b.scope,approvedHosts});
   const merged=await R.reconcile(r,prior,findings,documents,{today,approvedHosts,review});
   s.ledgers[b.id]=merged.ledger;
   const audit=R.audit(r,merged.ledger,today);
   reviews.push({id:r._id,title:r.nombreBeca,scope:b.scope,verifiedCount:audit.verifiedCount,findings:audit.fields.filter(x=>x.ledger).map(x=>({key:x.key,status:x.status,stored:x.stored,proposed:x.ledger.value??null,source:x.ledger.source??null,reason:x.ledger.reason??x.ledger.receipt?.reason??x.detail??null})),tentative,difficulty,writeAllowed:false});
  }
  let sourceReport={totalSources:sources.length,results:[],statusCounts:{},mode:'not-run'};
  if(scanSources){sourceReport={...(await S.cycle({dir:path.join(dir,'sources'),sources,enableNetwork,transport,limit,now})),mode:transport?'simulated-transport':'public-read-only'};}
  const snapshotsFile=path.join(dir,'sources','source-snapshots.json'),snapshots=fs.existsSync(snapshotsFile)?readJSON(snapshotsFile):{};
  if(!scanSources&&Object.keys(snapshots).length)sourceReport={...sourceReport,statusCounts:Object.values(snapshots).reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1,a),{}),mode:'previous-snapshots'};
  const candidateReviews=candidates.map(c=>{const v=S.reviewCandidate(c,snapshots,sources,today,rows);return {title:c?.fields?.nombreBeca||null,status:v.status,matches:v.matches||[],missingEvidence:v.missingEvidence||[],errors:v.errors||v.validation?.errors||[],review:v.validation?.review||[],writeAllowed:false};});
  // Keep a persistent round-robin within priority: don't always re-plan the first incomplete fichas.
  const due=rows.map(r=>({r,a:R.audit(r,s.ledgers[r._id]||{},today)})).filter(x=>x.a.fields.some(f=>!['confirmed','not_informed'].includes(f.status)));
  const expired=r=>date(r.fechaFinAplicacion)&&r.fechaFinAplicacion<today?1:0;
  due.sort((a,b)=>expired(a.r)-expired(b.r)||(s.lastPlanned[a.r._id]||0)-(s.lastPlanned[b.r._id]||0)||a.a.storedCount-b.a.storedCount);
  s.round++;
  const plans=due.slice(0,limit).map(({r})=>{s.lastPlanned[r._id]=s.round;const p=R.plan(r,s.ledgers[r._id]||{},today);return {id:r._id,title:r.nombreBeca,scope:p.scope,mode:p.mode,storedPercent:p.report.storedPercent,verifiedPercent:p.report.verifiedPercent,queries:p.queries};});
  const stats=reportBase(rows,s.ledgers,today);
  const report={mode:'read-only-staging',today,round:s.round,generatedAt:new Date(now).toISOString(),...stats,sourceReport,plans,reviews,candidateReviews,writeAllowed:false};
  s.history.push({round:s.round,today,planned:plans.length,reviewed:reviews.length,sourceChecks:sourceReport.results.length,candidates:candidateReviews.length});s.history=s.history.slice(-100);
  // State and an embedded last report are one authoritative atomic local checkpoint.
  s.lastReport=report;atomic(file,s);return report;
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
function status(dir){const file=path.join(dir,'pipeline-state.json');if(!fs.existsSync(file))return null;const s=validateState(readJSON(file));return {report:s.lastReport||null,history:s.history};}
function cliArgs(argv){const keys=['--dir','--inventory','--today','--bundle','--hosts','--limit'];const o={};for(let i=0;i<argv.length;i+=2){if(!keys.includes(argv[i])||typeof argv[i+1]!=='string'||argv[i+1].startsWith('--'))throw Error('Argumento inválido');o[argv[i].slice(2)]=argv[i+1];}return o;}
if(require.main===module){
 (async()=>{const a=cliArgs(process.argv.slice(2));if(!a.dir||!a.inventory||!a.today)throw Error('Uso: node pipeline.js --dir <privado> --inventory <inventario.json> --today AAAA-MM-DD [--bundle propuestas.json] [--hosts hosts.json]');
 const input=a.bundle?readJSON(a.bundle):{},hosts=a.hosts?readJSON(a.hosts):[];
 const r=await runCycle({dir:a.dir,records:readJSON(a.inventory),today:a.today,bundles:input.bundles||[],candidates:input.candidates||[],approvedHosts:hosts,limit:a.limit?Number(a.limit):5});
 console.log(JSON.stringify({mode:r.mode,round:r.round,inventory:r.inventory.total,reviews:r.reviews.length,plans:r.plans.length,sourceChecks:r.sourceReport.results.length,writeAllowed:r.writeAllowed},null,2));
 })().catch(e=>{console.error(e.message);process.exitCode=1;});
}
module.exports={runCycle,status};
