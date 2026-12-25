// Standalone worker, never imported by the main application. No database adapter, secrets or deploy.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const R=require('./direct-research'),S=require('./source-cycle'),P=require('./pipeline');
const SOURCES=require('./sources.json');
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'});
function read(file,max=30_000_000){const stat=fs.statSync(file);if(!stat.isFile()||stat.size>max)throw Error('Entrada inválida');return JSON.parse(fs.readFileSync(file,'utf8'))}
function atomic(file,value){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(tmp,file);}
async function tick({dir,records,bindings=[],sources=SOURCES,enableNetwork=false,transport,now=Date.now(),limit=5}){
 if(!dir||!Array.isArray(records)||!Number.isInteger(limit)||limit<1||limit>10)throw Error('Parámetros inválidos');
 const {sources:registered,bindings:bound}=R.registryFor(records,bindings,sources);
 if(!registered.length)throw Error('No hay fuentes autorizadas');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const lock=path.join(dir,'scheduled.lock'),fd=fs.openSync(lock,'wx',0o600);
 try{
  const today=fmt.format(new Date(now)),srcdir=path.join(dir,'sources'),file=path.join(srcdir,'source-snapshots.json');
  // Network is opt-in. One source monitor shares host throttling across discovery and enrichment.
  const scan=enableNetwork||transport?await S.cycle({dir:srcdir,sources:registered,enableNetwork,transport,limit,now}):{results:[],statusCounts:{},totalSources:registered.length};
  const snapshots=fs.existsSync(file)?read(file):{};
  const extraction=R.makeBundles(bound,snapshots,today);
  // Rotate large binding queues; pipeline limits each reviewed batch to 25.
  const stateFile=path.join(dir,'scheduled-status.json'),previous=fs.existsSync(stateFile)?read(stateFile):{};
  const fingerprint=b=>b.scope+':'+b.documents[0].id;
  const pending=extraction.bundles.filter(b=>previous.processed?.[b.id]!==fingerprint(b));
  const bundles=pending.slice(0,25);
  const result=await P.runCycle({dir,records,today,bundles,sources:registered,approvedHosts:[...new Set(bound.map(b=>new URL(b.source.url).hostname))],limit,now});
  const processed=Object.fromEntries(bound.filter(b=>Object.hasOwn(previous.processed||{},b.id)).map(b=>[b.id,previous.processed[b.id]]));
  for(const b of bundles)processed[b.id]=fingerprint(b);
  const status={mode:'staging-read-only',today,round:result.round,network:transport?'test-transport':enableNetwork?'public-read-only':'disabled',sources:scan.results,sourceStatus:scan.statusCounts,inventory:result.inventory.total,queue:R.availableLinks(records,registered),bindings:bound.length,reviewedThisCycle:result.reviews.length,proposedFields:result.reviews.reduce((n,r)=>n+r.findings.filter(f=>f.status==='review').length,0),pendingBundles:pending.length-bundles.length,extraction:extraction.diagnostics,processed,writeAllowed:false};
  atomic(stateFile,status);return status;
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
function args(a){const o={};for(let i=0;i<a.length;i++){if(a[i]==='--read-public-sources'||a[i]==='--once'){o[a[i].slice(2)]=true;continue;}if(!['--dir','--inventory','--bindings','--interval-minutes'].includes(a[i])||!a[i+1]||a[i+1].startsWith('--'))throw Error('Argumento inválido');o[a[i].slice(2)]=a[++i];}return o;}
async function main(argv){
 const a=args(argv);if(!a.dir||!a.inventory)throw Error('Se requiere --dir y --inventory privado');
 const interval=Number(a['interval-minutes']||30);if(!Number.isInteger(interval)||interval<15||interval>360)throw Error('Intervalo de 15 a 360 minutos');
 let stop=false,timer=null,wake=null;function halt(){stop=true;clearTimeout(timer);wake?.();}
 process.on('SIGINT',halt);process.on('SIGTERM',halt);
 try{do{
  try{const st=await tick({dir:a.dir,records:read(a.inventory),bindings:a.bindings?read(a.bindings):[],enableNetwork:a['read-public-sources']===true});
   console.log(JSON.stringify({round:st.round,inventory:st.inventory,network:st.network,sourceChecks:st.sources.length,reviewed:st.reviewedThisCycle,proposedFields:st.proposedFields,writeAllowed:false}));
  }catch(e){console.error('Ciclo detenido:',String(e.message).slice(0,180));if(a.once)throw e;}
  if(!stop&&!a.once)await new Promise(resolve=>{wake=resolve;timer=setTimeout(resolve,interval*60000);});
 }while(!stop&&!a.once);}finally{process.removeListener('SIGINT',halt);process.removeListener('SIGTERM',halt);}
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={tick};
