// Candidate queue for TodoBeca. No network, MongoDB connection or production adapter.
'use strict';
const {createHash}=require('node:crypto');
const {isDeepStrictEqual:equal}=require('node:util');
const clone=structuredClone;
const own=(v,k)=>Object.hasOwn(v,k);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const kinds=['Doctorado','Fondos para investigación','Estancia de investigación','Grado','Maestría','Posdoctorado','Posgrado'];
const levels=['Secundario','Doctorado','Grado','Maestría','Posdoctorado','Posgrado'];
const strings=['nombreBeca','nivelAcademico','areaEstudio','universidadDestino','entidadBecaria','tipoBeca','duracion.duracionUnidad','requisitos.nivelAcademicoMin','informacionAdicional.sitioWeb'];
const lists=['paisDestino','regionDestino','paisPostulante','requisitos.examenesRequeridos','requisitos.otros'];
const bools=['requisitos.idiomaCondicion','requisitos.avalUnivProcedencia','requisitos.avalUnivDestino','requisitos.cartaRecomendacion','requisitos.promedioCondicion','requisitos.necesidadEconom','cobertura.matricula','cobertura.estipendio','cobertura.pasajes','cobertura.seguroMedico','cobertura.alojamiento'];
const nums=['cantCupos','duracion.duracionMinima','duracion.duracionMaxima','requisitos.edadMax','requisitos.promedioMin','cobertura.montoMensualMin','cobertura.montoMensualMax','dificultad'];
const dates=['fechaInicioAplicacion','fechaFinAplicacion','fechaInicioPrograma'];
const allowed=new Set([...strings,...lists,...bools,...nums,...dates,'requisitos.idiomasRequeridos']);
const required=['nombreBeca','tipoBeca','nivelAcademico','areaEstudio','universidadDestino','entidadBecaria','paisDestino','regionDestino','paisPostulante','fechaInicioAplicacion','fechaFinAplicacion','duracion.duracionMinima','duracion.duracionMaxima','duracion.duracionUnidad','requisitos.otros','informacionAdicional.sitioWeb','dificultad'];
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
function validUrl(v,hosts){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname)}catch{return false}}
function val(k,v,hosts){
 if(strings.includes(k)){if(typeof v!=='string'||!v.trim()||v.length>450)return false;
 if(k==='tipoBeca')return kinds.includes(v);
 if(k==='nombreBeca')return /^Beca\b/i.test(v)&&v.length<=90;
 if(k==='nivelAcademico'||k==='requisitos.nivelAcademicoMin')return levels.includes(v);
 if(k==='duracion.duracionUnidad')return ['años','meses','semanas','días'].includes(v);
 if(k==='informacionAdicional.sitioWeb')return validUrl(v,hosts);
 return true;}
 if(lists.includes(k))return Array.isArray(v)&&v.length>0&&v.length<=200&&v.every(x=>typeof x==='string'&&x.trim()&&x.length<=1000)&&new Set(v).size===v.length;
 if(bools.includes(k))return typeof v==='boolean';
 if(nums.includes(k))return typeof v==='number'&&Number.isFinite(v)&&v>=0&&(k==='dificultad'?Number.isInteger(v)&&v>=1&&v<=5:k.startsWith('duracion.')?v>0:true);
 if(dates.includes(k))return date(v);
 if(k==='requisitos.idiomasRequeridos')return Array.isArray(v)&&v.length<=10&&v.every(x=>obj(x)&&Object.keys(x).every(k=>['idioma','nivelIdioma'].includes(k))&&typeof x.idioma==='string'&&x.idioma.trim()&&typeof x.nivelIdioma==='string'&&x.nivelIdioma.trim());
 return false;
}
function get(o,k){for(const p of k.split('.')){if(!obj(o)||!own(o,p))return null;o=o[p]}return o??null;}
function set(o,k,v){const ps=k.split('.');const last=ps.pop();for(const p of ps){if(!obj(o[p]))o[p]={};o=o[p];}o[last]=clone(v);}
function patch(o,fields){const n=clone(o);for(const [k,v] of Object.entries(fields))set(n,k,v);return n;}
function duplicate(a,b){
 return normalize(a.tipoBeca)===normalize(b.tipoBeca)&&(normalize(a.nombreBeca)===normalize(b.nombreBeca)||
 (normalize(a.universidadDestino)===normalize(b.universidadDestino)&&a.universidadDestino&&normalize(a.entidadBecaria)===normalize(b.entidadBecaria)));
}
function evidenceOk(e,hosts,today){return obj(e)&&validUrl(e.url,hosts)&&date(e.checkedOn)&&e.checkedOn<=today&&(Date.parse(today)-Date.parse(e.checkedOn))/86400000<=7&&typeof e.excerpt==='string'&&e.excerpt.trim().length>=15&&e.excerpt.length<=2000;}
function evaluate(state,c,policy){
 const errors=[],review=[];if(!obj(c)||!['create','update'].includes(c.action)||!obj(c.fields)||!obj(c.evidence))return {status:'blocked',errors:['Formato inválido'],review};
 if(!date(policy.today)||!Array.isArray(policy.hosts)||!policy.hosts.length)throw Error('Política inválida');
 const ks=Object.keys(c.fields);if(!ks.length||ks.length>100)errors.push('Campos vacíos o excesivos');
 for(const k of ks){
  if(!allowed.has(k)||!val(k,c.fields[k],policy.hosts))errors.push('Campo/valor no admitido: '+k);
  if(!own(c.evidence,k)||!evidenceOk(c.evidence[k],policy.hosts,policy.today))errors.push('Evidencia ausente, antigua o de fuente no autorizada: '+k);
 }
 if(Object.keys(c.evidence).some(k=>!own(c.fields,k)))errors.push('Evidencia sin campo asociado');
 let before=null;
 if(c.action==='update'){
  before=state.records.find(r=>r._id===c.id)||null;
  if(!before||!obj(c.before)||typeof c.expectedRevision!=='number'||before._revision!==c.expectedRevision)errors.push('ID o revisión desactualizada');
  if(before&&obj(c.before))for(const k of ks)if(!own(c.before,k)||!equal(get(before,k),c.before[k]))errors.push('Valor anterior no coincide: '+k);
 } else {
  for(const k of required)if(!own(c.fields,k))review.push('Dato requerido pendiente: '+k);
  if(own(c,'id'))errors.push('El ID de alta lo genera el motor');
  if(!bools.filter(k=>k.startsWith('cobertura.')).some(k=>c.fields[k]===true))review.push('No hay beneficio financiero acreditado');
 }
 if(errors.length)return {status:'blocked',errors,review};
 const after=patch(before||{},c.fields);
 const open=after.fechaInicioAplicacion,close=after.fechaFinAplicacion,start=after.fechaInicioPrograma;
 if(!date(close)||close<policy.today)errors.push('Convocatoria vencida o fecha no verificable');
 if(date(open)&&date(close)&&open>close)errors.push('Fechas de aplicación invertidas');
 if(date(start)&&date(close)&&start<close)review.push('Inicio del programa anterior al cierre');
 const lo=get(after,'duracion.duracionMinima'),hi=get(after,'duracion.duracionMaxima');if(lo!==null&&hi!==null&&lo>hi)errors.push('Duración invertida');
 if(get(after,'cobertura.montoMensualMin')!==null&&get(after,'cobertura.montoMensualMax')!==null&&get(after,'cobertura.montoMensualMin')>get(after,'cobertura.montoMensualMax'))errors.push('Importes invertidos');
 const duplicates=state.records.filter(r=>r._id!==before?._id&&duplicate(after,r)).map(r=>r._id);
 if(duplicates.length)review.push('Posible duplicado: '+duplicates.join(', '));
 if(c.action==='update'&&before&&ks.every(k=>equal(get(before,k),c.fields[k])))return {status:errors.length?'blocked':'unchanged',errors,review,before,after};
 // Evidence is syntactically checked, NOT fetched or semantically verified.
 // Only isolated fictitious inputs can be applied by this candidate engine.
 if(policy.mode!=='simulation'||policy.hosts.some(h=>!h.endsWith('.test')))review.push('Requiere verificación independiente de fuente y entorno de staging autorizado');
 return {status:errors.length?'blocked':review.length?'review':'ready',errors,review,before,after};
}
function emptyState(){return {mode:'simulation',records:[],queue:[],journal:[],sequence:0};}
function assertSimulation(s){if(!obj(s)||s.mode!=='simulation'||!Array.isArray(s.records)||!Array.isArray(s.queue)||!Array.isArray(s.journal)||s.records.some(r=>!/^DEMO-\d+$/.test(r._id)))throw Error('El almacén no es ficticio');}
function enqueue(s,c,policy){
 assertSimulation(s);
 const key=hash(c),existing=s.queue.find(q=>q.key===key);if(existing)return clone(existing);
 const report=evaluate(s,c,policy);
 const entry={key,candidate:clone(c),status:report.status,errors:report.errors,review:report.review};
 s.queue.push(entry);return clone(entry);
}
function run(s,policy,limit=5){
 assertSimulation(s);if(policy.mode!=='simulation'||!policy.hosts.every(h=>h.endsWith('.test')))throw Error('La escritura real está deshabilitada');
 if(!Number.isInteger(limit)||limit<1||limit>25)throw Error('Límite de lote inválido');
 let applied=0;
 for(const q of s.queue){
  if(q.status!=='ready'||applied>=limit)continue;
  const r=evaluate(s,q.candidate,policy);q.status=r.status;q.errors=r.errors;q.review=r.review;
  if(r.status!=='ready')continue;
  const before=r.before,after=r.after;
  if(before){after._revision=before._revision+1;s.records=s.records.map(v=>v._id===before._id?after:v);}
  else{after._id='DEMO-'+String(++s.sequence).padStart(5,'0');after._revision=1;s.records.push(after);}
  q.status='applied';q.recordId=after._id;
  s.journal.push({key:q.key,action:q.candidate.action,id:after._id,before:clone(before),after:clone(after),date:policy.today});applied++;
 }
 return {applied,counts:counts(s)};
}
function counts(s){return s.queue.reduce((o,q)=>(o[q.status]=(o[q.status]||0)+1,o),{});}
module.exports={emptyState,evaluate,enqueue,run,counts,get,duplicate};
