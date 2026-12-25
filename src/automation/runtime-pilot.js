// Opt-in, bounded, read-only Mongo audit. No external calls, writes, public route or inventory export.
'use strict';
const FIELDS={
 missingMin:'duracion.duracionMinima',missingMax:'duracion.duracionMaxima',
 missingUnit:'duracion.duracionUnidad',missingStart:'fechaInicioPrograma',
 missingImage:'imagen',missingOtherRequirements:'requisitos.otros'
};
const MAX_TIME_MS=2000,INTERVAL_MS=6*60*60*1000;
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const fieldMissing=p=>({$in:[{$ifNull:['$'+p,null]},[null,'',[]]]});
const validDate=v=>({$cond:[{$eq:[{$type:v},'string']},{$cond:[{$regexMatch:{input:v,regex:'^[0-9]{4}-[0-9]{2}-[0-9]{2}$'}},
 // Round-trip to avoid accepting a calendar overflow normalized by a parser.
 {$let:{vars:{parsed:{$dateFromString:{dateString:v,format:'%Y-%m-%d',timezone:'UTC',onError:null,onNull:null}}},in:{$cond:[{$eq:[{$dateToString:{date:'$$parsed',format:'%Y-%m-%d',timezone:'UTC',onNull:null}},v]},'$$parsed',null]}}},
 null]},null]});
const normalized=v=>({$cond:[{$eq:[{$type:v},'string']},{$toLower:{$trim:{input:v}}},'']});
function auditPipeline(today){
 if(!dateOk(today))throw Error('Fecha inválida');
 const counters=Object.fromEntries(Object.entries(FIELDS).map(([key,p])=>[key,{$sum:{$cond:[fieldMissing(p),1,0]}}]));
 return [
  {$project:{_id:0,nombreBeca:1,tipoBeca:1,fechaFinAplicacion:1,fechaInicioPrograma:1,'duracion.duracionMinima':1,'duracion.duracionMaxima':1,'duracion.duracionUnidad':1,'requisitos.otros':1,imagen:1}},
  {$facet:{
   completeness:[
    {$set:{_validClose:validDate('$fechaFinAplicacion')}},
    {$group:{_id:null,total:{$sum:1},...counters,
      expired:{$sum:{$cond:[{$and:[{$ne:['$_validClose',null]},{$lt:['$fechaFinAplicacion',today]}]},1,0]}},
      invalidClose:{$sum:{$cond:[{$eq:['$_validClose',null]},1,0]}}
    }},
    {$project:{_id:0}}
   ],
   duplicates:[
    {$group:{_id:{name:normalized('$nombreBeca'),type:normalized('$tipoBeca')},count:{$sum:1}}},
    {$match:{'_id.name':{$ne:''},'_id.type':{$ne:''},count:{$gt:1}}},
    {$group:{_id:null,groups:{$sum:1},records:{$sum:'$count'}}},
    {$project:{_id:0}}
   ]
  }}
 ];
}
const nonnegative=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
function safeCounters(result,today){
 if(!Array.isArray(result)||result.length!==1||!Array.isArray(result[0].completeness)||!Array.isArray(result[0].duplicates)||result[0].completeness.length>1||result[0].duplicates.length>1)throw Error('Resultado inválido');
 const x=result[0].completeness[0]||{},dups=result[0].duplicates[0]||{};
 const stats=Object.fromEntries(['total',...Object.keys(FIELDS),'expired','invalidClose'].map(k=>[k,x[k]??0]));
 const groups=dups.groups??0,records=dups.records??0;
 if(!Object.values(stats).every(nonnegative)||!nonnegative(groups)||!nonnegative(records)||Object.values(stats).some(v=>v>stats.total)||stats.expired+stats.invalidClose>stats.total||records>stats.total||groups*2>records)throw Error('Contadores inválidos');
 return {mode:'read-only',date:today,...stats,duplicateGroups:groups,possibleDuplicateRecords:records,writeAllowed:false};
}
async function auditOnce(model,today){
 if(model?.db?.readyState!==1||typeof model.aggregate!=='function')throw Error('Base no disponible');
 const result=await model.aggregate(auditPipeline(today)).option({maxTimeMS:MAX_TIME_MS,allowDiskUse:false}).exec();
 return safeCounters(result,today);
}
function localToday(now=Date.now()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));
 const get=t=>parts.find(p=>p.type===t)?.value;
 return get('year')+'-'+get('month')+'-'+get('day');
}
// Only a fixed mode enables the audit. Every other configuration is inert.
// No retry storms, missed-cycle replay, network or DB connection of its own.
function startPilot({model,mode,log=()=>{},now=Date.now,scheduler=setTimeout,cancel=clearTimeout}={}){
 if(mode!=='read-only')return null;
 let stopped=false,busy=false,timer=null;
 const emit=data=>{try{log(data)}catch{/* Logging must not affect service. */}};
 async function tick(){
  if(stopped||busy)return;
  busy=true;
  try{
   if(model?.db?.readyState!==1)emit({mode:'read-only',status:'skipped-db-not-ready',writeAllowed:false});
   else emit({status:'ok',...await auditOnce(model,localToday(now()))});
  }catch{emit({mode:'read-only',status:'failed',writeAllowed:false});}
  finally{
   busy=false;
   if(!stopped){timer=scheduler(tick,INTERVAL_MS);timer?.unref?.();}
  }
 }
 timer=scheduler(tick,60_000);timer?.unref?.();
 return {stop(){stopped=true;if(timer!==null)cancel(timer);}};
}
// Offline equivalent for the user's private export; no ID or title appears in output.
function auditSnapshot(rows,today){
 if(!dateOk(today)||!Array.isArray(rows)||rows.length>10000)throw Error('Inventario inválido');
 const stats={total:rows.length,...Object.fromEntries(Object.keys(FIELDS).map(k=>[k,0])),expired:0,invalidClose:0};
 const duplicates=new Map();
 for(const row of rows){
  if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Ficha inválida');
  for(const [key,p] of Object.entries(FIELDS)){
   const value=p.split('.').reduce((a,k)=>a&&typeof a==='object'&&Object.hasOwn(a,k)?a[k]:null,row);
   if(value==null||value===''||(Array.isArray(value)&&value.length===0))stats[key]++;
  }
  if(!dateOk(row.fechaFinAplicacion))stats.invalidClose++;
  else if(row.fechaFinAplicacion<today)stats.expired++;
  if(typeof row.nombreBeca==='string'&&typeof row.tipoBeca==='string'&&row.nombreBeca.trim()&&row.tipoBeca.trim()){
   const k=JSON.stringify([row.nombreBeca.trim().toLowerCase(),row.tipoBeca.trim().toLowerCase()]);
   duplicates.set(k,(duplicates.get(k)||0)+1);
  }
 }
 const counts=[...duplicates.values()].filter(n=>n>1);
 return safeCounters([{completeness:[stats],duplicates:[{groups:counts.length,records:counts.reduce((a,b)=>a+b,0)}]}],today);
}
module.exports={auditPipeline,auditOnce,startPilot,auditSnapshot,localToday,MAX_TIME_MS,INTERVAL_MS};
