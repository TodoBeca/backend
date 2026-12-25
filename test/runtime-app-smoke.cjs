'use strict';
// Test only on a disposable runner with synthetic local Mongo; never load production config.
const test=require('node:test'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{randomBytes}=require('node:crypto');
const {once}=require('node:events');
const enabled=process.env.GITHUB_ACTIONS==='true'&&process.env.TODOBECA_SYNTHETIC_MONGO_TEST==='1';
const sleep=ms=>new Promise(res=>setTimeout(res,ms));
test('Full backend starts with disabled pilot; public GET routes continue working',{skip:!enabled,timeout:90_000},async()=>{
 const mongoose=require('mongoose');
 const dbName='todobeca_synthetic_app_'+randomBytes(6).toString('hex');
 const uri='mongodb://fixture_root:fixture_password@127.0.0.1:27019/'+dbName+'?authSource=admin';
 const db=await mongoose.createConnection(uri,{serverSelectionTimeoutMS:8000,autoIndex:false,autoCreate:false}).asPromise();
 const fixture={nombreBeca:'Synthetic smoke scholarship',tipoBeca:'Grado',nivelAcademico:'Grado',areaEstudio:'Abierto',paisDestino:['Fictitious destination'],paisPostulante:['Fictitious origin'],regionDestino:['Fictitious region'],dificultad:3};
 await db.db.collection('becas').insertOne(fixture);
 await db.close();
 const port=18088;
 // Permit only fixture config. Do not inherit any secrets or real database URI.
 const child=spawn(process.execPath,['app.js'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_ENV:'production',PORT:String(port),DB_CNN:uri,OPENAI_API_KEY:'synthetic-not-a-real-api-key',EMAIL_USER:'fixture@example.test',EMAIL_PASS:'synthetic-not-a-real-password',TODOBECA_PILOT_MODE:'disabled'},stdio:['ignore','pipe','pipe']});
 let log='',exited=false;child.stdout.on('data',x=>{log=(log+x.toString()).slice(-12000)});child.stderr.on('data',x=>{log=(log+x.toString()).slice(-12000)});child.on('exit',()=>{exited=true});
 try{
  let response;
  for(let i=0;i<30;i++){
   if(exited)throw Error('Synthetic backend exited before health check');
   if(log.includes('Conectado a la base de datos')){
    try{response=await fetch('http://127.0.0.1:'+port+'/beca/getBecas',{headers:{Origin:'https://todobeca.com'},signal:AbortSignal.timeout(2000)});if(response.ok)break;}catch{}
   }
   await sleep(1000);
  }
  assert.ok(response?.ok,'Backend public listing must respond HTTP 200');
  assert.equal(response.headers.get('access-control-allow-origin'),'https://todobeca.com');
  const list=await response.json();assert.equal(list.length,1);assert.equal(list[0].nombreBeca,fixture.nombreBeca);
  const s=await fetch('http://127.0.0.1:'+port+'/sitemap.xml',{signal:AbortSignal.timeout(5000)});
  assert.equal(s.status,200);assert.match(await s.text(),/synthetic-smoke-scholarship/);
  assert.doesNotMatch(log,/TODOBECA_PILOT/);
  const verify=await mongoose.createConnection(uri,{serverSelectionTimeoutMS:8000,autoIndex:false,autoCreate:false}).asPromise();
  try{assert.equal(await verify.db.collection('becas').countDocuments(),1);const after=await verify.db.collection('becas').findOne();assert.equal(after.nombreBeca,fixture.nombreBeca);}finally{await verify.close()}
  console.log('Full backend startup, scholarship GET, public CORS, sitemap, and unchanged fixture confirmed with pilot disabled.');
 }finally{
  if(!exited){const done=once(child,'exit');child.kill('SIGTERM');await Promise.race([done,sleep(2000)]);if(!exited)child.kill('SIGKILL');}
 }
});
