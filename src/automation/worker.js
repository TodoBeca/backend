// Local, isolated persistent queue. No production access and no automatic start.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const E=require('./engine');
function readJSON(file,max=2_000_000){const stat=fs.statSync(file);if(!stat.isFile()||stat.size>max)throw Error('Archivo no admitido');return JSON.parse(fs.readFileSync(file,'utf8'));}
function cycle({dir,input,policy,limit=5}){
 if(policy.mode!=='simulation'||!Array.isArray(policy.hosts)||!policy.hosts.length||!policy.hosts.every(h=>h.endsWith('.test')))throw Error('Solo modo ficticio');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=path.join(dir,'simulation-state.json'),lock=path.join(dir,'simulation.lock'),temp=path.join(dir,'simulation-state.tmp');
 const fd=fs.openSync(lock,'wx',0o600);
 try{
  const s=fs.existsSync(file)?readJSON(file,20_000_000):E.emptyState();
  if(input){const candidates=readJSON(input);if(!Array.isArray(candidates)||candidates.length>1000)throw Error('Lote debe contener hasta 1000 candidatos');
   for(const c of candidates)E.enqueue(s,c,policy);}
  const result=E.run(s,policy,limit);
  fs.writeFileSync(temp,JSON.stringify(s,null,2),{mode:0o600});fs.renameSync(temp,file);return result;
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
function args(argv){const o={};for(let i=0;i<argv.length;i+=2){if(!['--dir','--input','--today','--limit'].includes(argv[i])||typeof argv[i+1]!=='string'||argv[i+1].startsWith('--'))throw Error('Argumento inválido');o[argv[i].slice(2)]=argv[i+1];}return o;}
if(require.main===module){
 try{const a=args(process.argv.slice(2));if(!a.dir||!a.today)throw Error('Uso: node src/automation/worker.js --dir <directorio-prueba> --today AAAA-MM-DD [--input <lote.json>] [--limit 5]');
  console.log(JSON.stringify(cycle({dir:a.dir,input:a.input,limit:a.limit?Number(a.limit):5,policy:{mode:'simulation',hosts:['uni.example.test'],today:a.today}}),null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={cycle};
