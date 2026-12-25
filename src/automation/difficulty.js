// Proposed TodoBeca difficulty rubric, v1. Assessment for an eligible applicant;
// NOT an admission/award probability. Read-only: never updates beca.dificultad.
'use strict';
const WEIGHTS=Object.freeze({competition:50,academic:30,process:20});
const LABELS=['Muy baja','Baja','Media','Alta','Muy alta'];
const ACADEMIC=Object.freeze({
 basic:1,             // explicit basic eligibility; no additional academic threshold
 standard:2,          // standard admission / academic qualification for the level
 minimum:3,           // explicit grades or additional language/academic threshold
 distinction:4,       // documented academic excellence, distinction or high threshold
 exceptional:5       // documented top academic rank or exceptional research achievements
});
const PROCESS=Object.freeze({
 simple:1,            // short application, basic identification/eligibility
 documents:2,         // standard transcripts, CV or typical supporting documents
 additional:3,       // references, essay, translations or a test, beyond standard documents
 multistage:4,        // admission/endorsement plus funding application, or several stages
 intensive:5          // substantial proposal/portfolio, extra assessments and several stages
});
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
function evidence(e,{today,scope,approvedHosts}){
 if(!e||e.scope!==scope||e.reviewed!==true||!date(e.checkedOn)||e.checkedOn>today||(Date.parse(today)-Date.parse(e.checkedOn))/86400000>365||typeof e.reason!=='string'||e.reason.trim().length<20)return false;
 try{const u=new URL(e.url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&approvedHosts.includes(u.hostname);}catch{return false;}
}
function competition(c){
 if(c.kind==='guaranteed'&&c.allEligibleFunded===true)return {value:1,basis:'La fuente confirma asignación a todos los elegibles'};
 if(c.kind!=='ratio'||!Number.isInteger(c.awards)||!Number.isInteger(c.eligibleApplicants)||c.eligibleApplicants<=0||c.awards<0||c.awards>c.eligibleApplicants||c.sameCohort!==true)return null;
 // No assumption about awards vs. applicants from different cycles or applicant types.
 const ratio=c.awards/c.eligibleApplicants;
 const value=ratio>=.5?1:ratio>=.25?2:ratio>=.1?3:ratio>=.03?4:5;
 return {value,basis:'Relación histórica de adjudicaciones sobre postulaciones elegibles del mismo ciclo',observedRatio:ratio};
}
function assess(input,{today,scope,approvedHosts=[]}={}){
 if(!date(today)||typeof scope!=='string'||!scope||!Array.isArray(approvedHosts))throw Error('Política de evaluación inválida');
 const dimensions={};const unknown=[];
 for(const k of Object.keys(WEIGHTS)){
  const v=input?.[k];let result=null;
  if(v&&evidence(v.evidence,{today,scope,approvedHosts})){
   if(k==='competition')result=competition(v);
   else {const table=k==='academic'?ACADEMIC:PROCESS;if(Object.hasOwn(table,v.category))result={value:table[v.category],basis:v.category};}
  }
  if(result)dimensions[k]={...result,evidence:structuredClone(v.evidence),weight:WEIGHTS[k]};else unknown.push(k);
 }
 const points=Object.keys(dimensions).reduce((s,k)=>s+dimensions[k].value*WEIGHTS[k],0);
 const missingWeight=unknown.reduce((s,k)=>s+WEIGHTS[k],0);
 const low=Math.max(1,Math.round((points+missingWeight)/100)),high=Math.min(5,Math.round((points+5*missingWeight)/100));
 // No phantom middle score: if data missing, give an interval, not a publishable level.
 const value=unknown.length?null:Math.round(points/100);
 return {version:'difficulty-v1',status:unknown.length?'provisional':'reviewed-input',value,label:value?LABELS[value-1]:null,range:[low,high],dimensions,unknown,
  scope,writeAllowed:false,note:'Indicador orientativo para postulantes elegibles; no predice la probabilidad individual. Categorías y pertinencia de evidencia requieren revisión independiente.'};
}
module.exports={WEIGHTS,LABELS,ACADEMIC,PROCESS,assess};
