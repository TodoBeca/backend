'use strict';
// Synthetic integration test only. No production connection, no environment URI.
const test=require('node:test'),assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const R=require('../src/automation/runtime-pilot');
const enabled=process.env.TODOBECA_SYNTHETIC_MONGO_TEST==='1'&&process.env.GITHUB_ACTIONS==='true';
const today='2026-12-25';
const base={nombreBeca:'Synthetic scholarship',tipoBeca:'Grado',fechaFinAplicacion:'2027-01-15',duracion:{duracionMinima:1,duracionMaxima:4,duracionUnidad:'años'},requisitos:{otros:['Synthetic condition']},imagen:'synthetic-image',fechaInicioPrograma:'2027-09-15',informacionAdicional:{correoContacto:'synthetic@example.test'}};
test('MongoDB 7 — synthetic dataset, exact counters, read-only authorization and no changed records',{skip:!enabled,timeout:60_000},async()=>{
 const mongoose=require('mongoose');
 // Fixed isolated loopback service in GitHub Actions; never use app config or production secrets.
 const dbName='todobeca_synthetic_'+randomBytes(6).toString('hex');
 const adminUri='mongodb://fixture_root:fixture_password@127.0.0.1:27019/'+dbName+'?authSource=admin';
 const admin=await mongoose.createConnection(adminUri,{serverSelectionTimeoutMS:8000,autoIndex:false,autoCreate:false}).asPromise();
 let reader;
 try{
  await admin.db.command({createUser:'fixture_reader',pwd:'fixture_read_only',roles:[{role:'read',db:dbName}]});
  await admin.db.createCollection('synthetic_becas');
  const uri='mongodb://fixture_reader:fixture_read_only@127.0.0.1:27019/'+dbName+'?authSource='+dbName;
  reader=await mongoose.createConnection(uri,{serverSelectionTimeoutMS:8000,autoIndex:false,autoCreate:false}).asPromise();
  const model=reader.model('Synthetic',new mongoose.Schema({},{strict:false,autoIndex:false,autoCreate:false}),'synthetic_becas');
  const c=admin.db.collection('synthetic_becas');
  assert.deepEqual(await R.auditOnce(model,today),R.auditSnapshot([],today));
  const rows=[
   base,{...base,nombreBeca:' SYNTHETIC SCHOLARSHIP ',fechaFinAplicacion:'2026-12-01',imagen:null,requisitos:{otros:[]}},
   {...base,nombreBeca:'Bad date 1',fechaFinAplicacion:'2027-02-29',duracion:{}},
   {...base,nombreBeca:'Bad date 2',fechaFinAplicacion:'2027-04-31'},
   {...base,nombreBeca:'Bad date 3',fechaFinAplicacion:'2027-01-01T00:00:00Z'},
   {...base,nombreBeca:'Bad date 4',fechaFinAplicacion:123},
   {...base,nombreBeca:'Bad date 5',fechaFinAplicacion:null},
   {...base,nombreBeca:'Closing today',fechaFinAplicacion:today},
   {...base,nombreBeca:'Valid leap year',fechaFinAplicacion:'2028-02-29'},
   {...base,nombreBeca:'Different academic level',tipoBeca:'Maestría'},
   {...base,nombreBeca:'Blank fields',duracion:{duracionMinima:null,duracionUnidad:''},imagen:'',requisitos:{otros:null},fechaInicioPrograma:''},
   {nombreBeca:'Sparse synthetic',tipoBeca:'Grado'}
  ];
  // A representative load without copying or recreating any real scholarship data.
  for(let i=rows.length;i<1000;i++)rows.push({...base,nombreBeca:'Synthetic record '+i,fechaFinAplicacion:i%3===0?'2026-01-01':'2027-02-01'});
  const expected=R.auditSnapshot(rows,today);
  await c.insertMany(structuredClone(rows));
  const before=await c.find({}).sort({_id:1}).toArray();
  assert.equal(before.length,1000);
  const actual=await R.auditOnce(model,today);
  assert.deepEqual(actual,expected);
  assert.equal(actual.invalidClose,6);
  assert.equal(actual.possibleDuplicateRecords,2);
  assert.doesNotMatch(JSON.stringify(actual),/Synthetic scholarship|example\.test|_id/);
  // The test identity is read-only; verify a harmless synthetic write fails with Unauthorized.
  await assert.rejects(reader.db.collection('synthetic_becas').updateOne({nombreBeca:'No matching synthetic row'},{$set:{never:true}}),e=>e.code===13);
  const again=await R.auditOnce(model,today);
  const after=await c.find({}).sort({_id:1}).toArray();
  assert.deepEqual(again,actual);
  assert.deepEqual(after,before);
  console.log('Synthetic MongoDB checks passed: empty inventory, 1000 fictitious records, invalid dates, read-only user, repeated audit, unchanged records.');
 }finally{
  if(reader)await reader.close();
  await admin.close();
 }
});
