'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/automation/runtime-pilot');
const base={nombreBeca:'Beca de prueba',tipoBeca:'Grado',fechaFinAplicacion:'2027-02-10',duracion:{duracionMinima:1,duracionMaxima:3,duracionUnidad:'años'},requisitos:{otros:['Prueba']},fechaInicioPrograma:'2027-09-15',imagen:'foto ficticia',informacionAdicional:{correoContacto:'no-exportar@example.test'}};
test('snapshot counts and no identifying record fields',()=>{
 const r=R.auditSnapshot([base,{...base,nombreBeca:' BECA DE PRUEBA ',fechaFinAplicacion:'2026-12-01',imagen:null,requisitos:{otros:[]}}, {...base,nombreBeca:'Otra',fechaFinAplicacion:'2027-02-29',duracion:{}}],'2026-12-25');
 assert.equal(r.total,3);assert.equal(r.expired,1);assert.equal(r.invalidClose,1);assert.equal(r.missingImage,1);assert.equal(r.missingOtherRequirements,1);assert.equal(r.missingMin,1);assert.equal(r.missingMax,1);assert.equal(r.missingUnit,1);assert.equal(r.possibleDuplicateRecords,2);assert.equal(r.duplicateGroups,1);assert.equal(r.writeAllowed,false);assert.doesNotMatch(JSON.stringify(r),/Beca de prueba|example.test|Otra/);
});
test('pipeline has no write stage, sensitive fields or unbounded disk use',()=>{
 const p=R.auditPipeline('2026-12-25'),s=JSON.stringify(p);
 assert.doesNotMatch(s,/\$out|\$merge|correoContacto|paisPostulante|sitioWeb/);
 assert.throws(()=>R.auditPipeline('2026-02-30'));
 assert.equal(p[0].$project._id,0);
});
test('audit uses one read aggregation and returns only validated counters',async()=>{
 let calls=0;const m={db:{readyState:1},aggregate(p){calls++;assert.deepEqual(p,R.auditPipeline('2026-12-25'));return {option(o){assert.deepEqual(o,{maxTimeMS:2000,allowDiskUse:false});return this},async exec(){return [{completeness:[{total:2,expired:1}],duplicates:[],doNotLog:'secret'}]}}}};
 const x=await R.auditOnce(m,'2026-12-25');assert.equal(x.total,2);assert.equal(x.expired,1);assert.equal(calls,1);assert.equal(x.doNotLog,undefined);
});
test('no connection or work when disabled: default, incorrect or write flag',()=>{
 for(const mode of [undefined,'','write','READ-ONLY','true'])assert.equal(R.startPilot({mode,model:{get db(){throw Error('connection')}},scheduler(){throw Error('timer')}}),null);
});
test('bounded scheduling, failed run hidden, no concurrent/retry storm and stoppable',async()=>{
 let now=0,scheduled=[],cancelled=0,logs=[],calls=0;
 const scheduler=(fn,ms)=>{const t={fn,ms,unref(){}};scheduled.push(t);return t};
 const m={db:{readyState:1},aggregate(){calls++;return {option(){return this},async exec(){throw Error('private value')}}}};
 const h=R.startPilot({mode:'read-only',model:m,log:x=>logs.push(x),now:()=>now,scheduler,cancel(){cancelled++}});
 assert.equal(scheduled[0].ms,60000);await scheduled.shift().fn();assert.equal(calls,1);assert.equal(logs[0].status,'failed');assert.doesNotMatch(JSON.stringify(logs),/private value/);assert.equal(scheduled[0].ms,R.INTERVAL_MS);h.stop();await scheduled.shift().fn();assert.equal(calls,1);assert.equal(cancelled,1);
});
test('disconnected model skipped, no DB call',async()=>{
 let cb,logs=[];R.startPilot({mode:'read-only',model:{db:{readyState:0},aggregate(){throw Error('should not run')}},log:x=>logs.push(x),scheduler(fn){cb=fn;return {unref(){}}}});
 await cb();assert.equal(logs[0].status,'skipped-db-not-ready');
});
test('timezone is Buenos Aires; empty inventory valid',()=>{
 assert.equal(R.localToday(Date.parse('2026-12-26T01:00:00Z')),'2026-12-25');
 assert.equal(R.auditSnapshot([],'2026-12-25').total,0);
});
test('malformed or impossible server counts fail closed',async()=>{
 for(const data of [[],[{completeness:[{total:1,expired:2}],duplicates:[]}],[{completeness:[{total:2}],duplicates:[{groups:2,records:2}]}]])await assert.rejects(R.auditOnce({db:{readyState:1},aggregate(){return{option(){return this},async exec(){return data}}}},'2026-12-25'));
});
