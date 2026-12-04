// Estado de la app: se guarda en este teléfono y se fusiona con el del repo privado al sincronizar.
import { ENTRY, LINES } from './plan.js';

const KEY = 'mr-state-v1';
const tzNow = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'; } catch (e) { return 'America/New_York'; } };
export const blank = () => ({ v: 1, settings: { start: null, mh: 8, sh: 18, tz: tzNow(), updatedAt: 0 }, levels: { ...ENTRY, updatedAt: 0 }, days: {} });

function fix(s) { const b = blank(); s.settings = { ...b.settings, ...(s.settings || {}) }; s.levels = { ...b.levels, ...(s.levels || {}) }; s.days = s.days || {}; return s; }
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return fix(s); } catch (e) { } return blank(); }

const subs = [];
export const onSave = fn => subs.push(fn);
export function save(st) {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { }
  try { navigator.storage?.persist?.(); } catch (e) { }
  subs.forEach(fn => fn(st));
}
export function replace(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }

const now = () => Date.now();
function day(st, d) { const x = st.days[d] || (st.days[d] = {}); x.updatedAt = now(); return x; }
const lid = (L, i) => LINES[L].lv[i].id;

export function setSettings(st, patch) { Object.assign(st.settings, patch, { updatedAt: now() }); }
export function setMorning(st, d, m) { day(st, d).m = { p1: m.p1, p2: m.p2, p3: m.p3, side: !!m.side, at: now() }; }
export function setNoon(st, d, v) { day(st, d).noon = !!v; }
export function setNight(st, d, n) { const x = day(st, d); x.night = { pain: n.pain, at: now() }; x.loads = n.loads || []; x.notes = n.notes || ''; }

function everDone(st, L, before) { return Object.entries(st.days).some(([k, v]) => k < before && v.ex?.[L]?.done); }
export function logEx(st, d, L, data) {
  const first = !everDone(st, L, d), x = day(st, d);
  x.ex = x.ex || {};
  x.ex[L] = { ...data, lv: data.lv || lid(L, st.levels[L]), done: true, at: now() };
  if (first && !x.change && !['I1', 'I2'].includes(L)) x.change = { line: L, from: null, to: x.ex[L].lv, why: 'entra' };
}
export function delEx(st, d, L) { const x = day(st, d); if (x.ex) delete x.ex[L]; if (x.change?.line === L && x.change.why === 'entra') delete x.change; }

function move(st, d, L, delta, why) {
  const n = LINES[L].lv.length, from = st.levels[L], to = Math.max(0, Math.min(n - 1, from + delta));
  if (to === from) return false;
  st.levels[L] = to; st.levels.updatedAt = now();
  day(st, d).change = { line: L, from: lid(L, from), to: lid(L, to), why };
  return true;
}
export const applyUp = (st, d, L) => move(st, d, L, 1, 'sube');
export const applyDown = (st, d, L, steps = 1) => move(st, d, L, -steps, 'baja');
export function setCrisis(st, d, L) { day(st, d).crisis = true; if (L) move(st, d, L, -2, 'crisis'); }
export function setLevelManual(st, d, L, i) { move(st, d, L, i - st.levels[L], 'manual'); }
export function resetDay(st, d) { delete st.days[d]; }

// Fusión entre dos copias: gana la versión más reciente de cada día, de los ajustes y de los escalones.
const newer = (a, b) => !a ? b : !b ? a : ((b.updatedAt || 0) > (a.updatedAt || 0) ? b : a);
export function merge(a, b) {
  const out = { v: 1, settings: { ...newer(a.settings, b.settings) }, levels: { ...newer(a.levels, b.levels) }, days: {} };
  for (const k of new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])) out.days[k] = newer(a.days?.[k], b.days?.[k]);
  return fix(out);
}
export const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
