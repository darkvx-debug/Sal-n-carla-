import { LINES, cues, ORDER, ISO, ADDN, SHORT, DOC_URL } from './plan.js';
import { drawFig, drawTest } from './figs.js';
import * as E from './engine.js';
import * as S from './store.js';
import * as Y from './sync.js';

const $ = q => document.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const fmt = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => E.parse(d).toLocaleDateString('es', o);
const dec1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');

let st = S.load();
let view = 'hoy', today = E.todayStr(), sel = today, editMorning = false, dismissUp = '', sheet = null, wipeAsk = false, installEvt = null, msg = '', waiting = null;
let syncState = Y.getCfg() ? 'idle' : 'off', syncAt = 0, syncErr = '', tSync = 0;

/* ---------- guardar y sincronizar ---------- */
function commit() { S.save(st); render(); scheduleSync(); }
function scheduleSync(ms = 2500) { if (!Y.getCfg()) return; syncState = navigator.onLine ? 'pending' : 'offline'; paintStatus(); clearTimeout(tSync); tSync = setTimeout(runSync, ms); }
async function runSync() {
  if (!Y.getCfg()) { syncState = 'off'; paintStatus(); return; }
  if (!navigator.onLine) { syncState = 'offline'; paintStatus(); return; }
  syncState = 'busy'; paintStatus();
  try {
    const r = await Y.syncNow(() => st, ns => { st = ns; S.replace(st); });
    if (r.ok) { syncState = 'ok'; syncAt = r.at; syncErr = ''; }
    if (!sheet) render(); else paintStatus();
    Y.refreshSubscription().catch(() => { });
  } catch (e) { syncState = 'err'; syncErr = e.message; paintStatus(); if (view === 'ajustes') render(); }
}
const STAT = { off: 'Solo en este teléfono', idle: 'Sin sincronizar', pending: 'Guardando…', busy: 'Guardando…', ok: 'Guardado', offline: 'Sin conexión: se guarda luego', err: 'Error al guardar' };
function paintStatus() { const el = $('#stat'); if (el) { el.textContent = STAT[syncState]; el.dataset.s = syncState; } }

/* ---------- piezas comunes ---------- */
const rng = (id, l, v, key) => `<label class="rg${key ? ' key' : ''}"><span>${l}</span><span class="rgw"><input type="range" min="0" max="10" step="1" id="${id}" value="${v}"><output>${v}</output></span></label>`;
const sec = (t, s) => `<div class="sec"><h2>${t}</h2><span>${s}</span></div>`;
const hours = (a, b, v) => { let o = ''; for (let h = a; h <= b; h++) o += `<option value="${h}"${h === +v ? ' selected' : ''}>${h}:00</option>`; return o; };

/* ---------- HOY ---------- */
function vHoy() {
  if (!st.settings.start) return onboarding();
  const p = E.plan(st, sel), s = E.session(st, sel), d = st.days[sel] || {};
  let h = dayHead(p, s);
  if (installEvt && !localStorage.getItem('mr-inst-x')) h += `<section class="card install"><img src="icons/icon-96.png" alt="" width="48" height="48"><div><b>Instala la app</b><p>Para abrirla desde la pantalla de inicio y usarla sin internet.</p></div><button class="btn sm" data-act="install">Instalar</button><button class="x" data-act="inst-x" aria-label="Ocultar">×</button></section>`;
  if (p.phase === 'pre') return h + `<section class="card pad"><p>Tu plan empieza el ${esc(fmt(st.settings.start))}. Ese día, al despertar, haces tu primera prueba.</p></section>`;
  h += morningCard(d, E.suggest(st, sel));
  if (s.iso) h += sec('Isométricos', s.prot ? `Al ${s.isoEff}/10 por el semáforo` : 'Unos 14 min, 60 s de descanso entre series') + ISO.map(L => exCard(L, s)).join('');
  if (s.lines.length) h += sec('Con movimiento', 'Antes, 5 min de bici suave. En este orden') + s.lines.map(L => exCard(L, s)).join('');
  if (s.deferred?.length && !s.prot) h += `<p class="note">Para la próxima sesión: ${s.deferred.map(L => esc(LINES[L].n)).join(', ')}. Solo entra una línea nueva por sesión.</p>`;
  if (!s.iso && !s.lines.length) h += `<section class="card pad rest"><h3>Descanso</h3><p>${esc(p.note || 'Hoy no toca hombro.')}</p></section>`;
  h += nightCard(d);
  h += `<p class="gym">${p.phase === 'cal' ? 'Resto del gimnasio: piernas, remo en T, curl de pie y tríceps en polea, igual que ya los haces. Nada nuevo hasta terminar la calibración.' : p.rest ? 'Hoy no entrenes el hombro. Piernas o fútbol, si te apetece.' : 'Resto del gimnasio: piernas sin barra en la espalda, remo en T, curl de pie y tríceps en polea. Nada de pecho, hombro, fondos ni planchas.'}</p>`;
  return h;
}
function onboarding() {
  return `<div class="dayhead" style="grid-template-columns:1fr"><div><h2>Empecemos</h2></div></div><section class="card pad"><p>Elige el día en que empiezas la calibración. Desde ese día, cada mañana te digo qué toca.</p><label class="fld"><span>Día de inicio</span><input type="date" id="st-start" value="${today}"></label><button class="btn" data-act="start">Empezar</button><p class="note">¿Ya la usabas en otro teléfono? Conecta «Guardar en GitHub» en Ajustes y se carga todo.</p></section>`;
}
function dayHead(p, s) {
  const t = p.phase === 'cal' ? `Día ${p.n}` : p.phase === 'week' ? cap(fmt(sel, { weekday: 'long' })) : 'Antes de empezar';
  const sub = p.phase === 'week' ? `${fmt(sel, { day: 'numeric', month: 'long' })} · día ${p.n}` : cap(fmt(sel));
  const chips = [];
  if (p.phase === 'cal') chips.push('Calibración'); if (p.phase === 'week') chips.push('Semana tipo');
  if (s.iso) chips.push('Isométricos'); if (s.lines?.length) chips.push(s.lines.length === 5 ? 'Las 5 líneas' : s.lines.map(L => SHORT[L]).join(' + '));
  if (s.iso || s.lines?.length) chips.push(`≈ ${E.minutes(s)} min`);
  return `<section class="dayhead"><button class="nav" data-act="prev" aria-label="Día anterior">‹</button><div><h2>${esc(t)}</h2><p>${esc(sub)}${sel === today ? ' · hoy' : ''}</p></div><button class="nav" data-act="next" aria-label="Día siguiente">›</button></section><div class="chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}${sel !== today ? '<button class="chip-btn" data-act="today">Ir a hoy</button>' : ''}</div>`;
}
function morningCard(x, sg) {
  const m = x.m, b = E.base(st, sel);
  let h = `<section class="card"><div class="fig"><svg viewBox="0 0 320 240" data-test="1" role="img" aria-label="Prueba de la mañana: brazo recto al frente con la palma arriba, y dónde presionar"></svg></div><div class="cb"><div class="ch"><h3>Prueba de la mañana</h3><span class="sub">1 minuto</span></div>`;
  if (!m || editMorning) {
    const v = m || { p1: 0, p2: 0, p3: 0, side: false };
    h += rng('p1', '1 · Dolor en reposo al despertar', v.p1) + rng('p2', '2 · Brazo recto al frente, palma arriba, sin peso, hasta el hombro, 3 veces', v.p2, 1) + rng('p3', '3 · Presión en el canal del bíceps (gira el brazo: notas el tendón rodar)', v.p3) + `<label class="tog"><input type="checkbox" id="side"${v.side ? ' checked' : ''}> Dormí sobre el lado derecho</label><button class="btn" data-act="m-save">Guardar prueba</button>`;
  } else {
    h += `<div class="mres"><div><b>${m.p2}</b><span>prueba 2</span></div><div><b>${m.p1}</b><span>reposo</span></div><div><b>${m.p3}</b><span>presión</span></div><div><b>${b == null ? '–' : dec1(b)}</b><span>tu base</span></div></div><button class="link" data-act="m-edit">Editar la prueba</button>`;
  }
  return h + `</div>${semBox(sg)}</section>`;
}
function semBox(sg) {
  const x = st.days[sel] || {}; let c = 'n', t = '', p = '', a = '';
  const lvTxt = L => `${LINES[L].n}: ${E.levelOf(st, L).id}`;
  switch (sg.k) {
    case 'test': t = 'Haz la prueba'; p = 'Antes de usar el brazo. Con la prueba 2 sale el semáforo de hoy.'; break;
    case 'base': t = 'Sacando tu base'; p = `Llevas ${Math.min(sg.have, 3)} de 3 mañanas. Desde el día 4, cada mañana tendrá su color.`; break;
    case 'red': {
      c = 'r'; t = 'Rojo'; p = 'Hoy y mañana, solo isométricos al 3/10.';
      const L = sg.lc?.line;
      if (L && !sg.applied) { const i = st.levels[L]; if (i > 0) { p += ` Baja un escalón en lo último que cambiaste: ${LINES[L].n}, ${LINES[L].lv[i].id} → ${LINES[L].lv[i - 1].id}.`; a += `<button class="btn" data-act="down" data-l="${L}">Bajar a ${LINES[L].lv[i - 1].id}</button>`; } else p += ` Lo último que cambiaste (${LINES[L].n}) ya está en su escalón más bajo.`; }
      else if (sg.applied) p += ' Ya bajaste el escalón.';
      if (!x.crisis) a += `<button class="btn ghost" data-act="crisis" data-l="${L || ''}">Es una crisis de varios días</button>`;
      if (x.noon) a += `<button class="btn ghost" data-act="noon" data-v="0">Me equivoqué: al mediodía ya no dolía</button>`;
      break; }
    case 'prot': c = 'r'; t = sg.prot.reason === 'crisis' ? 'Crisis' : 'Después del rojo'; p = sg.prot.reason === 'crisis' ? 'De 48 a 72 h, solo isométricos al 2–3/10. Luego vuelves dos escalones por debajo.' : 'Segundo día: solo isométricos al 3/10.'; break;
    case 'yellow': c = 'y'; t = 'Amarillo'; p = 'Repite el mismo escalón en todo.' + (sg.line ? ` Hoy entra ${ADDN[sg.line]} igualmente.` : ''); a = `<div class="ask"><span>¿Sigue el dolor al mediodía?</span><button class="btn ghost sm" data-act="noon" data-v="1">Sí, sigue</button></div>`; break;
    case 'applied': c = 'g'; t = 'Verde'; p = `Hoy ya cambiaste ${LINES[sg.ch.line].n}: ${sg.ch.from} → ${sg.ch.to}. Nada más por hoy.`; break;
    case 'new': c = 'g'; t = 'Verde'; p = `Hoy entra ${ADDN[sg.line]}.`; break;
    case 'cal': c = 'g'; t = 'Verde'; p = 'Sigue la calibración tal cual.'; break;
    case 'blocked': c = 'g'; t = 'Verde'; p = 'La media de la semana pasada subió: esta semana no subes ningún escalón.'; break;
    case 'up': c = 'g'; t = 'Verde';
      if (dismissUp === sel) p = 'Hoy repites tus escalones.';
      else { p = `Puedes subir ${lvTxt(sg.line)} → ${sg.to}. Es el único cambio de hoy.`; a = `<button class="btn" data-act="up" data-l="${sg.line}">Subir a ${sg.to}</button><button class="btn ghost" data-act="noup">Hoy no</button>`; }
      break;
    case 'same': c = 'g'; t = 'Verde'; p = 'Repite tus escalones: todavía no llevas 2 verdes seguidos en ninguno.'; break;
    default: return '';
  }
  return `<div class="sem ${c}"><b>${t}</b><p>${esc(p).replace(/([A-Z]\d?)-(\d)/g, '$1\u2011$2')}</p>${a ? `<div class="acts">${a}</div>` : ''}</div>`;
}
function exCard(L, s) {
  const Lv = E.levelOf(st, L), x = st.days[sel]?.ex?.[L], isNew = s.news?.includes(L), eff = ISO.includes(L) && s.prot ? s.isoEff : null;
  const meta = eff ? `Esfuerzo ${eff}/10 por el semáforo` + (Lv.m.includes(',') ? ', ' + Lv.m.split(', ').slice(1).join(', ') : '') : Lv.m;
  const warn = L === 'E' && st.levels.E >= 2 && st.levels.B < 5 ? '<p class="warn">Aún no: primero llega a B5 en la elevación frontal.</p>' : '';
  return `<article class="card ex${x?.done ? ' done' : ''}"><div class="fig"><svg viewBox="0 0 320 240" data-k="${L}"${eff ? ` data-eff="${eff}"` : ''} role="img" aria-label="${esc(LINES[L].n)}, ${Lv.id}: ${esc(Lv.m)}"></svg></div><div class="cb"><div class="ch"><h3>${esc(LINES[L].n)}</h3><span class="lvl">${x?.done ? x.lv : Lv.id}</span>${isNew ? '<span class="new">Nuevo hoy</span>' : ''}</div><div class="dose">${Lv.dose}</div><p class="meta">${esc(meta)}</p>${warn}<details class="tec"><summary>Cómo hacerlo</summary><ul>${cues(L, Lv).map(c => `<li>${esc(c)}</li>`).join('')}</ul></details>${x?.done ? `<button class="btn done" data-act="log" data-l="${L}">✓ Hecho${x.pain != null ? ` · dolor ${x.pain}/10` : ''} · editar</button>` : `<button class="btn" data-act="log" data-l="${L}">Registrar</button>`}</div></article>`;
}
function nightCard(x) {
  const n = x.night, loads = x.loads || [], LO = ['Moto', 'Carro largo', 'Fútbol', 'Cargas pesadas', 'Gesto brusco'];
  return `<section class="card pad"><div class="ch"><h3>Esta noche</h3><span class="sub">30 segundos</span></div>${rng('n-pain', 'Dolor esta noche (0–10)', n?.pain ?? 0)}<div class="tags" id="n-loads">${LO.map(t => `<label class="tg2"><input type="checkbox" value="${t}"${loads.includes(t) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div><label class="fld"><span>Notas</span><textarea id="n-notes" rows="2" placeholder="Algo que quieras recordar de hoy">${esc(x.notes || '')}</textarea></label><button class="btn ghost" data-act="n-save">${n ? 'Actualizar la noche' : 'Guardar la noche'}</button></section>`;
}

/* ---------- hoja de registro de un ejercicio ---------- */
function lastKg(L) { const ks = Object.keys(st.days).sort().reverse(); for (const k of ks) { const kg = st.days[k].ex?.[L]?.kg; if (kg != null && kg !== '') return kg; } return ''; }
function openSheet(L) {
  const Lv = E.levelOf(st, L), x = st.days[sel]?.ex?.[L], s = E.session(st, sel);
  let v;
  if (x) v = { ...x };
  else if (Lv.t === 'iso') v = { sets: Lv.sets, secs: Lv.s, eff: ISO.includes(L) && s.prot ? s.isoEff : Lv.e, pain: 0 };
  else if (Lv.t === 'rot') v = { irs: Lv.ir[0], irr: Lv.ir[1], ers: Lv.er[0], err: Lv.er[1], pain: 0 };
  else v = { sets: Lv.sets, reps: Lv.reps, kg: Lv.kg ?? lastKg(L), pain: 0 };
  sheet = { L, v, lv: x?.lv || Lv.id, t: Lv.t, dose: Lv.dose };
  paintSheet();
}
const STEPS = { sets: [1, 1, 10, ''], secs: [5, 5, 90, ' s'], reps: [1, 1, 40, ''], irs: [1, 1, 6, ''], irr: [1, 1, 30, ''], ers: [1, 1, 6, ''], err: [1, 1, 30, ''] };
const stepF = (f, l) => `<div class="st"><span>${l}</span><span class="stw"><button class="stp" data-act="dec" data-f="${f}" aria-label="Menos">−</button><output id="o-${f}">${sheet.v[f]}${STEPS[f][3]}</output><button class="stp" data-act="inc" data-f="${f}" aria-label="Más">+</button></span></div>`;
function paintSheet() {
  if (!sheet) { $('#sheet').innerHTML = ''; return; }
  const { L, v, t } = sheet, done = st.days[sel]?.ex?.[L]?.done;
  let f = '';
  if (t === 'iso') f = stepF('sets', 'Series') + stepF('secs', 'Segundos por serie') + rng('f-eff', 'Esfuerzo (0–10)', v.eff ?? 3);
  else if (t === 'rot') f = `<div class="pair"><b>Rotación interna</b>${stepF('irs', 'Series')}${stepF('irr', 'Repeticiones')}</div><div class="pair"><b>Rotación externa</b>${stepF('ers', 'Series')}${stepF('err', 'Repeticiones')}</div>`;
  else f = stepF('sets', 'Series') + stepF('reps', 'Repeticiones') + `<label class="st"><span>Peso (kg)</span><input type="number" inputmode="decimal" step="0.5" min="0" id="f-kg" value="${esc(v.kg ?? '')}" placeholder="—"></label>`;
  f += rng('f-pain', 'Dolor durante (0–10)', v.pain ?? 0, 1);
  $('#sheet').innerHTML = `<div class="scrim" data-act="sh-close"></div><div class="sh" role="dialog" aria-modal="true" aria-label="Registrar ${esc(LINES[L].n)}"><div class="grab"></div><h3>${esc(LINES[L].n)}</h3><p class="meta">${sheet.lv} · ${sheet.dose} · ${esc(fmt(sel, { weekday: 'long', day: 'numeric' }))}</p>${f}<p class="note">Hasta 3/10 durante está permitido. Si pasa de ahí, para y baja un escalón la próxima vez.</p><div class="acts"><button class="btn" data-act="sh-save">Guardar</button>${done ? '<button class="btn ghost danger" data-act="sh-del">Borrar este registro</button>' : ''}<button class="btn ghost" data-act="sh-close">Cancelar</button></div></div>`;
}

/* ---------- REGISTRO ---------- */
function vReg() {
  const s = st.settings.start; if (!s) return `<h2 class="vt">Registro</h2><section class="card pad"><p>Aún no has empezado el plan.</p></section>`;
  const list = []; for (let d = today < s ? s : today; d >= s && list.length < 150; d = E.addDays(d, -1)) list.push(d);
  return `<h2 class="vt">Registro</h2><ul class="list">${list.map(d => {
    const x = st.days[d] || {}, col = E.color(st, d), ss = E.session(st, d), tot = (ss.iso ? 2 : 0) + ss.lines.length, done = Object.values(x.ex || {}).filter(e => e.done).length;
    const ch = x.change ? ` · ${x.change.line} ${x.change.from ? x.change.from + '→' : 'entra '}${x.change.to}` : '';
    return `<li><button data-act="goto" data-d="${d}"><span class="dot ${col || 'n'}">${x.m?.p2 ?? '–'}</span><span class="li-m"><b>${esc(cap(fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })))}</b><small>Día ${E.dayN(st, d)}${tot ? ` · ${done} de ${tot} ejercicios` : ' · descanso'}${esc(ch)}${x.crisis ? ' · crisis' : ''}</small>${x.notes ? `<small class="nt">${esc(x.notes)}</small>` : ''}</span><span class="chev">›</span></button></li>`;
  }).join('')}</ul>`;
}

/* ---------- PROGRESO ---------- */
function chart() {
  const s = st.settings.start, N = Math.max(7, Math.min(42, E.diffDays(s, today) + 1)), W = 340, H = 190, l = 24, r = 8, t = 10, b = 26;
  const xs = i => l + (W - l - r) * i / (N - 1), ys = v => t + (H - t - b) * (1 - v / 10);
  let g = ''; for (const v of [0, 5, 10]) g += `<line class="gl0" x1="${l}" x2="${W - r}" y1="${ys(v)}" y2="${ys(v)}"/><text class="ax" x="${l - 6}" y="${ys(v) + 4}" text-anchor="end">${v}</text>`;
  const pts = [], bs = [];
  for (let i = 0; i < N; i++) { const d = E.addDays(today, i - N + 1), q = st.days[d]?.m?.p2; if (q != null) pts.push([xs(i), ys(q), E.color(st, d) || 'n']); const bb = E.base(st, d); if (bb != null) bs.push([xs(i), ys(bb)]); }
  const path = a => a.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  g += bs.length > 1 ? `<path class="bl" d="${path(bs)}"/>` : '';
  g += pts.length > 1 ? `<path class="pl" d="${path(pts)}"/>` : '';
  g += pts.map(p => `<circle class="${p[2]}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5"/>`).join('');
  g += `<text class="ax" x="${l}" y="${H - 6}">${esc(fmt(E.addDays(today, -N + 1), { day: 'numeric', month: 'short' }))}</text><text class="ax" x="${W - r}" y="${H - 6}" text-anchor="end">hoy</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prueba 2 de los últimos ${N} días y tu base">${g}</svg>`;
}
function vProg() {
  if (!st.settings.start) return `<h2 class="vt">Progreso</h2><section class="card pad"><p>Aún no has empezado el plan.</p></section>`;
  const ph = E.phase2(st, today), all = ph.every(x => x.ok);
  let h = `<h2 class="vt">Progreso</h2><section class="card pad"><h3>Prueba 2 y tu base</h3>${chart()}<p class="note">Cada punto es la prueba 2 de una mañana, con su color del semáforo. La línea discontinua es tu base.</p></section>`;
  h += `<section class="card pad"><h3>Tus escalones</h3><ul class="lvls">${[...ISO, ...ORDER].map(L => { const i = st.levels[L], n = LINES[L].lv.length; return `<li><span>${esc(LINES[L].n)}</span><b>${LINES[L].lv[i].id}</b><i style="--w:${Math.round((i + 1) / n * 100)}%"></i></li>`; }).join('')}</ul></section>`;
  h += `<section class="card pad"><h3>Para pasar a la Fase 2</h3><ul class="chk">${ph.map(x => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '○'} ${esc(x.t)}</li>`).join('')}</ul>${all ? '<div class="sem g" style="margin:0"><b>Listo</b><p>Cumples todo: toca preparar la Fase 2.</p></div>' : '<p class="note">Tienen que cumplirse los seis a la vez.</p>'}</section>`;
  if (E.stalled(st, today)) h += `<section class="card pad warnc"><h3>Toca ir al médico</h3><p>Han pasado 8 semanas desde la calibración y la elevación frontal no ha subido 3 escalones. Pide la artrorresonancia y cita con un traumatólogo de hombro.</p></section>`;
  return h;
}

/* ---------- AJUSTES ---------- */
function syncBlock(c) {
  if (c) return `<p>Conectado a <b>${esc(c.owner)}/${esc(c.repo)}</b>.</p><p class="note">${syncState === 'ok' ? 'Último guardado a las ' + new Date(syncAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : esc(STAT[syncState])}${syncErr ? '. ' + esc(syncErr) : ''}</p><div class="acts"><button class="btn" data-act="sync">Sincronizar ahora</button><button class="btn ghost" data-act="sync-off">Desconectar este teléfono</button></div>`;
  return `<p class="note">Tus datos se guardan en un repo privado tuyo: no se pierden si cambias de teléfono y puedo leerlos cuando me lo pidas.</p>
<details class="howto" open><summary>Cómo prepararlo (una sola vez)</summary><ol>
<li>Crea un repo <b>privado</b> en <a href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a>, por ejemplo <code>mi-recuperacion-datos</code>. No hace falta README.</li>
<li>Crea una clave en <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub › Fine-grained tokens</a>: nombre «Mi recuperación», caducidad de 1 año y acceso solo a ese repo.</li>
<li>En «Repository permissions» pon en <b>Read and write</b>: <b>Contents</b>, <b>Workflows</b> y <b>Actions</b>. Genera la clave y cópiala.</li>
<li>Pégala aquí con tu usuario y el nombre del repo.</li></ol></details>
<label class="fld"><span>Usuario de GitHub</span><input id="g-owner" value="darkvx-debug" autocapitalize="none" autocomplete="off" spellcheck="false"></label>
<label class="fld"><span>Repo privado</span><input id="g-repo" value="mi-recuperacion-datos" autocapitalize="none" autocomplete="off" spellcheck="false"></label>
<label class="fld"><span>Clave (token)</span><input id="g-token" type="password" autocomplete="off" placeholder="github_pat_…"></label>
${syncErr ? `<p class="warn">${esc(syncErr)}</p>` : ''}<button class="btn" data-act="connect">Conectar</button>`;
}
function avisosBlock(c) {
  const s = st.settings;
  if (!c) return '<p class="note">Para recibir avisos, primero conecta «Guardar en GitHub».</p>';
  if (Y.avisosOn()) return `<p>Avisos activos: prueba a las ${s.mh}:00 y sesión a las ${s.sh}:00, si aún no la registraste.</p><div class="acts"><button class="btn ghost" data-act="av-test">Enviar aviso de prueba</button><button class="btn ghost" data-act="av-off">Desactivar avisos</button></div>${msg ? `<p class="note">${esc(msg)}</p>` : ''}`;
  return `<p class="note">Te llega una notificación a esas horas aunque la app esté cerrada. La envía GitHub desde tu repo privado, sin coste.</p><button class="btn" data-act="av-on">Activar avisos</button>${msg ? `<p class="warn">${esc(msg)}</p>` : ''}`;
}
function vAjustes() {
  const c = Y.getCfg(), s = st.settings, standalone = matchMedia('(display-mode: standalone)').matches;
  return `<h2 class="vt">Ajustes</h2>
<section class="card pad"><h3>Plan</h3><label class="fld"><span>Día de inicio de la calibración</span><input type="date" id="a-start" value="${s.start || ''}"></label><button class="btn ghost" data-act="a-start">Guardar fecha</button><a class="lnk" href="${DOC_URL}" target="_blank" rel="noopener">Plan completo con las fuentes</a></section>
<section class="card pad"><h3>Recordatorios</h3><div class="row2"><label class="fld"><span>Prueba de la mañana</span><select id="a-mh">${hours(5, 11, s.mh)}</select></label><label class="fld"><span>Sesión</span><select id="a-sh">${hours(12, 22, s.sh)}</select></label></div>${avisosBlock(c)}</section>
<section class="card pad"><h3>Guardar en GitHub</h3>${syncBlock(c)}</section>
<section class="card pad"><h3>Escalones</h3><p class="note">Cámbialos a mano solo si el semáforo te lo pidió y no lo aplicaste desde Hoy.</p><ul class="lvm">${[...ISO, ...ORDER].map(L => { const i = st.levels[L]; return `<li><span>${esc(LINES[L].n)}</span><button class="stp" data-act="lv" data-l="${L}" data-d="-1"${i === 0 ? ' disabled' : ''} aria-label="Bajar escalón">−</button><b>${LINES[L].lv[i].id}</b><button class="stp" data-act="lv" data-l="${L}" data-d="1"${i === LINES[L].lv.length - 1 ? ' disabled' : ''} aria-label="Subir escalón">+</button></li>`; }).join('')}</ul></section>
<section class="card pad"><h3>Copia de seguridad</h3><div class="acts"><button class="btn ghost" data-act="export">Descargar copia</button><label class="btn ghost file">Cargar una copia<input type="file" accept="application/json,.json" id="a-import" hidden></label></div></section>
<section class="card pad"><h3>App</h3>${installEvt ? '<button class="btn" data-act="install">Instalar en el teléfono</button>' : standalone ? '<p class="note">Ya está instalada en este teléfono.</p>' : '<p class="note">Para instalarla: menú ⋮ de Chrome → «Instalar app» o «Añadir a pantalla de inicio».</p>'}<button class="btn ghost danger" data-act="wipe">${wipeAsk ? 'Toca otra vez para borrar todo de este teléfono' : 'Borrar los datos de este teléfono'}</button></section>`;
}

/* ---------- render ---------- */
function render() {
  const m = $('#main');
  m.innerHTML = view === 'hoy' ? vHoy() : view === 'registro' ? vReg() : view === 'progreso' ? vProg() : vAjustes();
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
  paintStatus(); bindFigs();
}

/* ---------- animaciones ---------- */
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, vis = new Set();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }), { rootMargin: '60px' });
function drawSvg(s, t) { try { if (s.dataset.test) s.innerHTML = drawTest(t); else { const L = s.dataset.k; s.innerHTML = drawFig(L, E.levelOf(st, L), t, s.dataset.eff ? { eff: +s.dataset.eff } : {}); } } catch (e) { } }
function bindFigs() { io.disconnect(); vis.clear(); document.querySelectorAll('svg[data-k],svg[data-test]').forEach(s => { drawSvg(s, 3.4); io.observe(s); }); }
function loop(ts) { if (!document.hidden) vis.forEach(s => drawSvg(s, ts / 1000)); requestAnimationFrame(loop); }
if (!RM) requestAnimationFrame(loop);

/* ---------- acciones ---------- */
const val = id => { const el = document.getElementById(id); return el ? +el.value : 0; };
document.addEventListener('input', e => { const t = e.target; if (t.type === 'range') { const o = t.nextElementSibling; if (o && o.tagName === 'OUTPUT') o.textContent = t.value; } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'a-mh' || t.id === 'a-sh') { S.setSettings(st, { [t.id === 'a-mh' ? 'mh' : 'sh']: +t.value, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || st.settings.tz }); commit(); }
  if (t.id === 'a-import' && t.files?.[0]) { t.files[0].text().then(txt => { try { const o = JSON.parse(txt); if (o?.v !== 1) throw 0; st = S.merge(st, o); msg = ''; commit(); } catch (err) { alertIn('Ese archivo no es una copia de esta app.'); } }); }
});
function alertIn(text) { msg = text; render(); }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act],[data-view]'); if (!b) return;
  if (b.dataset.view) { view = b.dataset.view; wipeAsk = false; msg = ''; render(); window.scrollTo(0, 0); return; }
  const a = b.dataset.act, L = b.dataset.l;
  switch (a) {
    case 'prev': sel = E.addDays(sel, -1); editMorning = false; render(); break;
    case 'next': sel = E.addDays(sel, 1); editMorning = false; render(); break;
    case 'today': sel = today; editMorning = false; render(); break;
    case 'start': { const v = $('#st-start')?.value; if (v) { S.setSettings(st, { start: v, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || st.settings.tz }); sel = today; commit(); } break; }
    case 'm-save': S.setMorning(st, sel, { p1: val('p1'), p2: val('p2'), p3: val('p3'), side: $('#side')?.checked }); editMorning = false; commit(); break;
    case 'm-edit': editMorning = true; render(); break;
    case 'noon': S.setNoon(st, sel, b.dataset.v === '1'); commit(); break;
    case 'up': S.applyUp(st, sel, L); commit(); break;
    case 'noup': dismissUp = sel; render(); break;
    case 'down': S.applyDown(st, sel, L, 1); commit(); break;
    case 'crisis': S.setCrisis(st, sel, L || null); commit(); break;
    case 'log': openSheet(L); break;
    case 'inc': case 'dec': { const f = b.dataset.f, [stp, mn, mx, u] = STEPS[f]; let v = +sheet.v[f] || 0; v = Math.max(mn, Math.min(mx, v + (a === 'inc' ? stp : -stp))); sheet.v[f] = v; const o = $('#o-' + f); if (o) o.textContent = v + u; break; }
    case 'sh-save': { const v = { ...sheet.v, lv: sheet.lv, pain: val('f-pain') }; if (sheet.t === 'iso') v.eff = val('f-eff'); if (sheet.t === 'reps') { const k = $('#f-kg')?.value; v.kg = k === '' ? null : +k; } S.logEx(st, sel, sheet.L, v); sheet = null; paintSheet(); commit(); break; }
    case 'sh-del': S.delEx(st, sel, sheet.L); sheet = null; paintSheet(); commit(); break;
    case 'sh-close': sheet = null; paintSheet(); break;
    case 'n-save': S.setNight(st, sel, { pain: val('n-pain'), loads: [...document.querySelectorAll('#n-loads input:checked')].map(i => i.value), notes: $('#n-notes')?.value.trim() || '' }); commit(); break;
    case 'goto': sel = b.dataset.d; view = 'hoy'; editMorning = false; render(); window.scrollTo(0, 0); break;
    case 'install': if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => { }); installEvt = null; render(); } break;
    case 'inst-x': localStorage.setItem('mr-inst-x', '1'); render(); break;
    case 'a-start': { const v = $('#a-start')?.value; if (v) { S.setSettings(st, { start: v }); commit(); } break; }
    case 'lv': { const i = st.levels[L] + Number(b.dataset.d); if (i >= 0 && i < LINES[L].lv.length) { S.setLevelManual(st, today, L, i); commit(); } break; }
    case 'export': { const blob = new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = `mi-recuperacion-${today}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); break; }
    case 'wipe': if (!wipeAsk) { wipeAsk = true; render(); } else { st = S.blank(); S.save(st); wipeAsk = false; sel = today; view = 'hoy'; render(); } break;
    case 'connect': {
      const cfg = { owner: $('#g-owner').value.trim(), repo: $('#g-repo').value.trim(), token: $('#g-token').value.trim() };
      if (!cfg.owner || !cfg.repo || !cfg.token) { syncErr = 'Rellena usuario, repo y clave.'; render(); break; }
      b.disabled = true; b.textContent = 'Conectando…';
      try { const ok = await Y.connect(cfg); Y.setCfg(ok); syncErr = ''; await runSync(); render(); }
      catch (err) { syncErr = err.message; render(); }
      break; }
    case 'sync': runSync(); break;
    case 'sync-off': Y.clearCfg(); localStorage.removeItem('mr-avisos'); syncState = 'off'; syncErr = ''; render(); break;
    case 'av-on': b.disabled = true; b.textContent = 'Activando…'; try { await runSync(); await Y.enableAvisos(); msg = 'Listo. Toca «Enviar aviso de prueba» para comprobarlo.'; } catch (err) { msg = err.message; } render(); break;
    case 'av-test': b.disabled = true; try { const r = await Y.testAviso(); msg = r === 'now' ? 'Enviado a GitHub: te llega en uno o dos minutos.' : 'Pedido: te llega en menos de una hora (la clave no tiene permiso de Actions para mandarlo al momento).'; } catch (err) { msg = err.message; } render(); break;
    case 'av-off': try { await Y.disableAvisos(); msg = ''; } catch (err) { msg = err.message; } render(); break;
    case 'upd': if (waiting) waiting.postMessage({ type: 'skip' }); break;
  }
});

/* ---------- ciclo de vida ---------- */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (view === 'hoy' || view === 'ajustes') render(); });
window.addEventListener('appinstalled', () => { installEvt = null; render(); });
window.addEventListener('online', () => runSync());
window.addEventListener('offline', () => { if (Y.getCfg()) { syncState = 'offline'; paintStatus(); } });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const t = E.todayStr(); if (t !== today) { if (sel === today) sel = t; today = t; render(); }
  if (Y.getCfg()) runSync();
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => { waiting = w; $('#upd').hidden = false; };
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
  }).catch(() => { });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; location.reload(); });
}
window.__mr = { st: () => st, set: ns => { st = ns; S.save(st); render(); }, sel: d => { sel = d; render(); }, view: v => { view = v; render(); }, today: d => { today = d; sel = d; render(); } };
render();
if (Y.getCfg()) runSync();
