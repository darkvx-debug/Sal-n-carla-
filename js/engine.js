// Motor de la Fase 1: base, semáforo, sesión del día, sugerencias y criterios. Funciones puras sobre el estado.
import { LINES, CAL, WEEK, ORDER, ISO } from './plan.js';

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, k) => { const d = parse(s); d.setDate(d.getDate() + k); return ymd(d); };
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const wday = s => parse(s).getDay();
export const todayStr = () => ymd(new Date());
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

export const levelOf = (st, L) => LINES[L].lv[st.levels[L]];
export function dayN(st, d) { const s = st.settings.start; return s ? diffDays(s, d) + 1 : null; }

export function plan(st, d) {
  const n = dayN(st, d);
  if (n == null) return { phase: 'none', n: null, iso: 0, lines: [] };
  if (n < 1) return { phase: 'pre', n, iso: 0, lines: [] };
  if (n <= 12) { const c = CAL[n - 1]; return { phase: 'cal', n, iso: c.iso, lines: [...c.lines], add: c.add || null, note: c.note || '', end: !!c.end }; }
  const w = (wday(d) + 6) % 7, W = WEEK[w];
  return { phase: 'week', n, iso: W.iso, lines: [...W.lines], w, note: W.note, rest: !W.iso && !W.lines.length };
}

const p2 = (st, d) => { const m = st.days[d]?.m; return m && Number.isFinite(m.p2) ? m.p2 : null; };
const sortedDays = st => Object.keys(st.days).sort();
function lastSunBefore(d) { const k = wday(d); return addDays(d, -(k === 0 ? 7 : k)); }

// Base: media de la prueba 2 de las 3 primeras mañanas; después, la de la última semana completa (lunes a domingo).
export function base(st, d) {
  const s = st.settings.start; if (!s) return null;
  if (dayN(st, d) <= 3) return null;
  const S = lastSunBefore(d);
  if (diffDays(s, S) >= 6) {
    const v = []; for (let i = 0; i < 7; i++) { const x = addDays(S, -i); if (x >= s) { const q = p2(st, x); if (q != null) v.push(q); } }
    if (v.length >= 3) return mean(v);
  }
  const f = sortedDays(st).filter(k => k >= s && k < d).map(k => p2(st, k)).filter(v => v != null).slice(0, 3);
  return f.length ? mean(f) : null;
}
export function firstMornings(st, d) { const s = st.settings.start; return sortedDays(st).filter(k => k >= s && k <= d && p2(st, k) != null).length; }

// Semáforo: g = igual o mejor que la base; y = +1 (r si sigue al mediodía); r = +2 o más.
export function color(st, d) {
  const q = p2(st, d); if (q == null) return null;
  const b = base(st, d); if (b == null) return 'base';
  const df = q - Math.round(b);
  if (df <= 0) return 'g';
  if (df === 1) return st.days[d]?.noon ? 'r' : 'y';
  return 'r';
}

// 48 h solo isométricos tras un rojo; 72 h tras una crisis.
export function protect(st, d) {
  for (const k of [0, 1]) { const x = addDays(d, -k); if (color(st, x) === 'r') return { reason: 'r', from: x }; }
  for (const k of [0, 1, 2]) { const x = addDays(d, -k); if (st.days[x]?.crisis) return { reason: 'crisis', from: x }; }
  return null;
}

function introduced(st, d) { const set = new Set(); for (const [k, v] of Object.entries(st.days)) if (k < d && v.ex) for (const L of ORDER) if (v.ex[L]?.done) set.add(L); return set; }

// Lo que toca un día: líneas del plan, con una sola línea nueva por sesión.
export function session(st, d) {
  const p = plan(st, d);
  if (p.phase === 'none' || p.phase === 'pre') return { ...p, lines: [], news: [], iso: 0 };
  const pr = protect(st, d);
  if (pr) return { ...p, lines: [], news: [], iso: 1, prot: pr, isoEff: pr.reason === 'crisis' ? 2 : 3 };
  const intro = introduced(st, d);
  let lines = p.lines, news = lines.filter(L => !intro.has(L));
  if (news.length > 1) { const keep = news[0]; lines = lines.filter(L => intro.has(L) || L === keep); news = [keep]; }
  const deferred = p.lines.filter(L => !lines.includes(L));
  return { ...p, lines, news, deferred };
}
export const minutes = s => 1 + (s.iso ? 14 : 0) + (s.lines.length ? 5 + s.lines.reduce((a, L) => a + LINES[L].min, 0) : 0);

export function lastChange(st, d) { const ks = sortedDays(st).filter(k => k < d && st.days[k].change); const k = ks[ks.length - 1]; return k ? { date: k, ...st.days[k].change } : null; }
function lastChangeDate(st, L) { let best = ''; for (const [k, v] of Object.entries(st.days)) if (v.change?.line === L && k > best) best = k; return best; }

// Verdes seguidos (mañana siguiente) en el escalón actual de una línea.
export function greens(st, L) {
  const cur = levelOf(st, L).id, ks = sortedDays(st); let c = 0;
  for (let i = ks.length - 1; i >= 0; i--) {
    const e = st.days[ks[i]].ex?.[L]; if (!e?.done) continue;
    if (e.lv !== cur) break;
    const r = color(st, addDays(ks[i], 1));
    if (r === 'g') c++; else if (r === 'y' || r === 'r') break;
  }
  return c;
}
export function canUp(st, L) { const i = st.levels[L], n = LINES[L].lv.length; if (i >= n - 1) return false; if (L === 'E' && i + 1 >= 2 && st.levels.B < 5) return false; return true; }

// Cada domingo se compara la semana con la anterior: si la media subió, esa semana no se sube nada.
export function weekMean(st, sunday) { const v = []; for (let i = 0; i < 7; i++) { const q = p2(st, addDays(sunday, -i)); if (q != null) v.push(q); } return v.length >= 3 ? mean(v) : null; }
export function blocked(st, d) { const S = lastSunBefore(d), a = weekMean(st, S), b = weekMean(st, addDays(S, -7)); return a != null && b != null && a > b; }

export function suggest(st, d) {
  const p = plan(st, d);
  if (p.phase === 'none') return { k: 'setup' };
  if (p.phase === 'pre') return { k: 'pre', n: p.n };
  const col = color(st, d), s = session(st, d);
  if (col == null) return { k: 'test' };
  if (col === 'base') return { k: 'base', have: firstMornings(st, d) };
  if (col === 'r') { const lc = lastChange(st, d); const applied = st.days[d]?.change && ['baja', 'crisis'].includes(st.days[d].change.why); return { k: 'red', lc, applied }; }
  if (s.prot) return { k: 'prot', prot: s.prot };
  if (col === 'y') return { k: 'yellow', line: s.news[0] || null };
  const today = st.days[d]?.change;
  if (today && today.why !== 'entra') return { k: 'applied', ch: today };
  if (s.news.length) return { k: 'new', line: s.news[0] };
  if (p.phase === 'cal') return { k: 'cal' };
  if (blocked(st, d)) return { k: 'blocked' };
  const isoToday = s.iso ? ISO : [];
  const others = ['A', 'C', 'D', 'E', ...ISO].filter(L => s.lines.includes(L) || isoToday.includes(L)).sort((a, b) => lastChangeDate(st, a).localeCompare(lastChangeDate(st, b)));
  const cands = [...(s.lines.includes('B') ? ['B'] : []), ...others];
  for (const L of cands) if (canUp(st, L) && greens(st, L) >= 2) return { k: 'up', line: L, from: levelOf(st, L).id, to: LINES[L].lv[st.levels[L] + 1].id };
  return { k: 'same' };
}

// Criterios para pasar a la Fase 2 (todos a la vez).
export function phase2(st, d) {
  const last = n => [...Array(n)].map((_, i) => addDays(d, -i));
  const noRed = n => last(n).every(x => color(st, x) !== 'r');
  const ks = sortedDays(st).filter(k => k <= d);
  const firstAt = (L, ids) => ks.find(k => ids.includes(st.days[k].ex?.[L]?.lv) && st.days[k].ex[L].done);
  const okAfter = (L, ids) => ks.some(k => { const e = st.days[k].ex?.[L]; return e?.done && ids.includes(e.lv) && ['g', 'y'].includes(color(st, addDays(k, 1))); });
  const bFirst = firstAt('B', ['B8', 'B9']);
  const p2ok = last(14).every(x => { const q = p2(st, x); return q != null && q <= 1; });
  const crisis = last(21).some((x, i, arr) => st.days[x]?.crisis || (color(st, x) === 'r' && i + 1 < arr.length && color(st, arr[i + 1]) === 'r'));
  return [
    { t: 'Línea B en B8 o B9 durante 2 semanas, sin rojos', ok: st.levels.B >= 8 && !!bFirst && diffDays(bFirst, d) >= 14 && noRed(14) },
    { t: 'I1-8 (brazo recto a 90°, 7/10) sin rojo', ok: st.levels.I1 === 7 && okAfter('I1', ['I1-8']) },
    { t: 'Línea A en A5', ok: st.levels.A === 4 },
    { t: 'Línea E en E3 o más, sin rojo', ok: st.levels.E >= 2 && okAfter('E', ['E3', 'E4']) },
    { t: 'Prueba 2 en 0–1 durante 14 días seguidos', ok: p2ok },
    { t: 'Ninguna crisis en las últimas 3 semanas', ok: !crisis && dayN(st, d) >= 21 }];
}

// Estancamiento: 8 semanas después de la calibración, la línea B debe haber subido 3 escalones (de B1 a B4 o más).
export function stalled(st, d) { const n = dayN(st, d); return n != null && n >= 13 + 56 && st.levels.B < 4; }
