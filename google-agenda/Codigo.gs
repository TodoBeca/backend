// Agenda de TodoBeca. Corre en tu cuenta de Google: mira qué tenés ocupado y crea las reuniones con Meet.
// Solo la usa el servidor de TodoBeca, con la dirección secreta que te da Google al implementarla.
const ZONA = 'America/Argentina/Buenos_Aires';
// Calendarios que se miran para saber si estás ocupado. 'primary' es el tuyo.
const CALENDARIOS = ['primary'];

function doPost(e) {
  let r;
  try {
    const p = JSON.parse(e.postData.contents);
    r = { ocupado: ocupado, reservar: reservar, cancelar: cancelar }[p.accion](p);
  } catch (error) {
    r = { error: 'interno', detalle: String(error).slice(0, 200) };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

// Las reuniones que se pidieron desde el sitio
function turnos(desde, hasta) {
  return (Calendar.Events.list('primary', {
    timeMin: desde, timeMax: hasta, singleEvents: true, maxResults: 500,
    privateExtendedProperty: 'todobeca=si',
  }).items || []).filter((x) => x.status !== 'cancelled');
}

function choques(desde, hasta) {
  const r = Calendar.Freebusy.query({ timeMin: desde, timeMax: hasta, items: CALENDARIOS.map((id) => ({ id: id })) });
  return CALENDARIOS.reduce((todo, id) => {
    const c = r.calendars[id];
    if (!c || c.errors) throw new Error('No se pudo leer el calendario ' + id);
    return todo.concat(c.busy.map((b) => [b.start, b.end]));
  }, []);
}

function feriados(desde, hasta) {
  try {
    return Calendar.Events.list('es.ar#holiday@group.v.calendar.google.com', {
      timeMin: desde, timeMax: hasta, singleEvents: true, maxResults: 100,
    }).items.filter((x) => /feriado|public holiday/i.test(x.description || '')).map((x) => x.start.date);
  } catch (error) {
    return [];
  }
}

function ocupado(p) {
  return {
    ocupado: choques(p.desde, p.hasta),
    turnos: turnos(p.desde, p.hasta).map((x) => x.start.dateTime),
    feriados: feriados(p.desde, p.hasta),
  };
}

function reservar(p) {
  const llave = LockService.getScriptLock();
  llave.waitLock(20000); // si dos personas eligen lo mismo a la vez, entra una sola
  try {
    const aire = (p.margen || 0) * 60000;
    const desde = new Date(+new Date(p.inicio) - aire + 1000).toISOString();
    const hasta = new Date(+new Date(p.fin) + aire - 1000).toISOString();
    if (choques(desde, hasta).length) return { error: 'ocupado' };
    const lejos = new Date(Date.now() + 90 * 864e5).toISOString();
    const suyos = turnos(new Date().toISOString(), lejos).some((x) => x.extendedProperties.private.mail === p.email);
    if (suyos) return { error: 'ya_tiene' };
    const evento = Calendar.Events.insert({
      summary: 'TodoBeca: reunión con ' + p.nombre,
      description: p.nombre + '\n' + p.email + '\n\n' + p.mensaje,
      start: { dateTime: p.inicio, timeZone: ZONA },
      end: { dateTime: p.fin, timeZone: ZONA },
      colorId: '8', // grafito
      extendedProperties: { private: { todobeca: 'si', mail: p.email } },
      conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 15 }] },
    }, 'primary', { conferenceDataVersion: 1 });
    let meet = evento.hangoutLink;
    for (let i = 0; !meet && i < 5; i++) {
      Utilities.sleep(700);
      meet = Calendar.Events.get('primary', evento.id).hangoutLink;
    }
    if (!meet) {
      Calendar.Events.remove('primary', evento.id);
      return { error: 'sin_meet' };
    }
    return { ok: true, id: evento.id, meet: meet };
  } finally {
    llave.releaseLock();
  }
}

function cancelar(p) {
  let evento;
  try {
    evento = Calendar.Events.get('primary', p.id);
  } catch (error) {
    return { ok: true, ya: true };
  }
  const datos = (evento.extendedProperties || {}).private || {};
  if (datos.todobeca !== 'si') return { error: 'no_es_turno' };
  if (evento.status === 'cancelled') return { ok: true, ya: true };
  Calendar.Events.remove('primary', p.id);
  return { ok: true, inicio: evento.start.dateTime, nombre: evento.summary.replace('TodoBeca: reunión con ', '') };
}

// Para probar a mano y dar los permisos la primera vez
function probar() {
  const hoy = new Date();
  console.log(JSON.stringify(ocupado({ desde: hoy.toISOString(), hasta: new Date(+hoy + 21 * 864e5).toISOString() })));
}
