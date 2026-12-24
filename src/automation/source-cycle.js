// Local read-only snapshots and candidate review. No writing to the scholarship database.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const S=require('./source-reader'),E=require('./engine');
const SOURCES=require('./sources.json');
function readState(file){if(!fs.existsSync(file))return {};const stat=fs.statSync(file);if(!stat.isFile()||stat.size>30_000_000)throw Error('Estado no admitido');const v=JSON.parse(fs.readFileSync(file,'utf8'));if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Estado inválido');return v;}
async function cycle({dir,sources=SOURCES,enableNetwork=false,transport,limit=5,now=Date.now()}){
 if(!dir)throw Error('Directorio de pruebas requerido');
 if(!transport&&!enableNetwork)throw Error('Red deshabilitada');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});const file=path.join(dir,'source-snapshots.json'),lock=path.join(dir,'source-cycle.lock'),tmp=path.join(dir,'source-snapshots.tmp');const fd=fs.openSync(lock,'wx',0o600);
 try{
  const config=S.registry(sources),before=readState(file);
  // Preserve only IDs in the current registry; changing a source URL resets its baseline.
  const clean=Object.fromEntries(config.filter(x=>before[x.id]?.url===x.url).map(x=>[x.id,before[x.id]]));
  const report=await S.scan(config,clean,{enableNetwork,transport,limit,now});
  fs.writeFileSync(tmp,JSON.stringify(report.state),{mode:0o600});fs.renameSync(tmp,file);
  return {results:report.results,statusCounts:Object.values(report.state).reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1,a),{}),totalSources:config.length};
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
function reviewCandidate(candidate,snapshots,sources=SOURCES,today,records=[]){
 const config=S.registry(sources);
 if(!candidate||!candidate.fields||!candidate.evidence||typeof candidate.fields!=='object'||Array.isArray(candidate.fields))return {status:'blocked',errors:['Formato de candidato inválido']};
 const failures=[],matches=[];
 for(const field of Object.keys(candidate.fields)){
  const evidence=candidate.evidence[field],source=config.find(x=>x.url===evidence?.url);
  if(!source||!S.evidenceInSnapshot(source,evidence,snapshots[source.id],today))failures.push(field);
  else matches.push(field);
 }
 const validation=E.evaluate({records},candidate,{mode:'read-only',hosts:[...new Set(config.map(x=>new URL(x.url).hostname))],today});
 return {status:failures.length||validation.errors.length?'blocked':'review',matches,missingEvidence:failures,validation,qualification:'Coincidencia textual únicamente. Exige verificación semántica y autorización antes de publicar; esta función no escribe.'};
}
if(require.main===module){
 const a=process.argv.slice(2);
 // No implicit network, no service startup. Explicit isolated directory + opt-in.
 if(a.length!==3||a[0]!=='--dir'||a[2]!=='--read-public-sources'){console.error('Uso: node src/automation/source-cycle.js --dir <directorio-privado-prueba> --read-public-sources');process.exitCode=1;}
 else cycle({dir:a[1],enableNetwork:true}).then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e.message);process.exitCode=1;});
}
module.exports={cycle,reviewCandidate};
