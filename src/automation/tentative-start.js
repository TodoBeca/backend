// Explicitly tentative academic-start fallback. Never writes the existing date field.
'use strict';
const R=require('./research');
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const windows={'marzo-abril':'03-15','septiembre-octubre':'09-15'};
const pending=reason=>({status:'pending',reason,writeAllowed:false});
function sourceOk(c,today,hosts){
 if(!c||!Number.isInteger(c.year)||c.year<2000||c.year>2100||!Object.hasOwn(windows,c.window)||!date(c.checkedOn)||c.checkedOn>today||(Date.parse(today)-Date.parse(c.checkedOn))/86400000>365||typeof c.evidence!=='string'||c.evidence.trim().length<15||c.calendarReviewed!==true)return false;
 try{const u=new URL(c.url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname);}catch{return false;}
}
// calendars are inputs from a separate reviewed official calendar registry.
// A country-wide academic calendar is an approximation, not program evidence.
function propose(record,calendars,{today,approvedHosts=[],programException=false}={}){
 if(!date(today)||!Array.isArray(calendars)||!Array.isArray(approvedHosts))throw Error('Parámetros inválidos');
 const scope=R.scope(record);
 if(date(record.fechaInicioPrograma))return pending('Ya existe una fecha registrada; verificarla sin sustituirla por una aproximación');
 if(programException)return pending('El programa tiene un calendario especial o individual');
 if(!Array.isArray(record.paisDestino)||!record.paisDestino.length)return pending('País de destino no definido');
 const countries=[...new Set(record.paisDestino.map(norm))];
 const inputs=[];
 for(const country of countries){
  const matches=calendars.filter(c=>norm(c?.country)===country&&sourceOk(c,today,approvedHosts));
  const dates=[...new Set(matches.map(c=>String(c.year)+'-'+windows[c.window]))];
  if(dates.length!==1)return pending('Calendario de ingreso o año no confirmado, o hay varios períodos posibles: '+country);
  inputs.push({value:dates[0],source:matches[0].url,country:matches[0].country,window:matches[0].window,checkedOn:matches[0].checkedOn});
 }
 if(new Set(inputs.map(c=>c.value)).size!==1)return pending('Los países de destino tienen calendarios distintos');
 const value=inputs[0].value;
 if(value<today)return pending('La fecha tentativa ya pasó');
 if(date(record.fechaFinAplicacion)&&value<record.fechaFinAplicacion)return pending('La fecha tentativa es anterior al cierre de la convocatoria');
 const [y,m,d]=value.split('-');
 const reason='Fecha orientativa según el período habitual de inicio y el año de ingreso revisado; no confirma el día exacto de este programa.';
 return {status:'estimated',value,label:d+'/'+m+'/'+y+' (tentativa)',scope,reason,sources:inputs,
  finding:{field:'fechaInicioPrograma',scope,kind:'estimate',value,reason},writeAllowed:false};
}
module.exports={propose};
