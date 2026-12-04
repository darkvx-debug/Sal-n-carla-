// Envía los recordatorios de la app «Mi recuperación». Lo ejecuta GitHub Actions cada hora en el repo privado.
// Lee registro.json (horas, zona horaria, día de inicio y lo ya registrado) y avisos/push.json (suscripción y claves).
import fs from 'node:fs';
import webpush from 'web-push';

const read = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const reg = read('registro.json') || { settings: {}, days: {} };
const push = read('avisos/push.json');
if (!push?.subscription || !push.vapidPublic || !push.vapidPrivate) { console.log('Sin suscripción: nada que enviar.'); process.exit(0); }

const s = reg.settings || {}, days = reg.days || {};
const tz = s.tz || 'America/New_York';
const P = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(process.env.AHORA ? new Date(process.env.AHORA) : new Date()).map(x => [x.type, x.value]));
const today = `${P.year}-${P.month}-${P.day}`, hour = Number(P.hour) % 24;
const utc = d => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
const wd = new Date(utc(today)).getUTCDay();
const n = s.start ? Math.round((utc(today) - utc(s.start)) / 864e5) + 1 : 0;
const NEW = { 4: 'la elevación frontal (B1)', 6: 'el curl en banco Scott (A2)', 8: 'la supinación (C1)', 10: 'las rotaciones con banda (D1)', 12: 'el empuje en la pared (E1)' };
const kind = n < 1 ? 'none' : n <= 12 ? (n === 7 ? 'restiso' : NEW[n] ? 'mov' : 'iso') : wd === 0 ? 'rest' : [1, 3, 5].includes(wd) ? 'full' : 'iso';
const d = days[today] || {};
const msgs = [];

if (process.env.PRUEBA === 'si' || (push.testAt && Date.now() - push.testAt < 65 * 60e3))
  msgs.push({ title: 'Avisos activados', body: 'Así te llegarán los recordatorios de tu recuperación.', tag: 'prueba' });
if (kind !== 'none' && hour === Number(s.mh ?? 8) && !d.m)
  msgs.push({ title: 'Prueba de la mañana', body: kind === 'rest' ? 'Domingo de descanso. Haz la prueba: la app recalcula hoy tu base.' : n <= 12 ? `Día ${n} de calibración. Antes de usar el brazo: las 3 pruebas.` : 'Antes de usar el brazo: las 3 pruebas, y mira tu semáforo.', tag: 'manana' });
if (['mov', 'full', 'iso'].includes(kind) && hour === Number(s.sh ?? 18) && !Object.values(d.ex || {}).some(e => e?.done))
  msgs.push({ title: kind === 'iso' ? 'Hoy tocan isométricos' : 'Hoy toca tu sesión', body: kind === 'mov' ? `Isométricos y movimiento. Hoy entra ${NEW[n]}, si el semáforo no salió rojo.` : kind === 'full' ? 'Sesión completa: isométricos y las 5 líneas, unos 50 minutos.' : 'Solo isométricos, unos 15 minutos.', tag: 'sesion' });

if (!msgs.length) { console.log(`Nada que avisar a las ${hour} h (${today}, día ${n}).`); process.exit(0); }
if (process.env.SOLO_MOSTRAR === 'si') { console.log(JSON.stringify(msgs)); process.exit(0); }
webpush.setVapidDetails(push.subject || 'https://github.com', push.vapidPublic, push.vapidPrivate);
for (const m of msgs) {
  try { await webpush.sendNotification(push.subscription, JSON.stringify(m), { TTL: 4 * 3600, urgency: 'normal' }); console.log('Enviado:', m.title); }
  catch (e) { console.log('No se pudo enviar', m.title, e.statusCode || '', e.body || e.message); }
}
