// Sincronización con el repo privado (API de GitHub) y avisos push enviados por GitHub Actions.
import { merge, canon } from './store.js';

const CFG = 'mr-sync', API = 'https://api.github.com';
export const getCfg = () => { try { return JSON.parse(localStorage.getItem(CFG)) || null; } catch (e) { return null; } };
export const setCfg = c => localStorage.setItem(CFG, JSON.stringify(c));
export const clearCfg = () => localStorage.removeItem(CFG);

const enc = s => { const b = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(bin); };
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

class GhError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
async function gh(cfg, path, opts = {}) {
  let r;
  try {
    r = await fetch(API + path, { cache: 'no-store', ...opts, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });
  } catch (e) { throw new GhError(0, 'Sin conexión con GitHub.'); }
  return r;
}
async function fail(r) {
  let m = ''; try { m = (await r.json()).message || ''; } catch (e) { }
  const t = { 401: 'La clave no es válida o caducó.', 403: 'La clave no tiene permiso para esto.', 404: 'No encuentro el repo o el archivo: revisa el nombre y que la clave tenga acceso.' }[r.status];
  return new GhError(r.status, t || `GitHub respondió ${r.status}${m ? ': ' + m : ''}.`);
}
const repoPath = (cfg, p) => `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}${p}`;
const filePath = (cfg, p) => repoPath(cfg, '/contents/' + p.split('/').map(encodeURIComponent).join('/'));

async function getFile(cfg, p) {
  const r = await gh(cfg, filePath(cfg, p));
  if (r.status === 404) return null;
  if (!r.ok) throw await fail(r);
  const j = await r.json();
  return { sha: j.sha, text: dec(j.content || '') };
}
async function putFile(cfg, p, text, sha, message) {
  const r = await gh(cfg, filePath(cfg, p), { method: 'PUT', body: JSON.stringify({ message, content: enc(text), ...(sha ? { sha } : {}) }) });
  if (!r.ok) throw await fail(r);
  return (await r.json()).content.sha;
}

// Comprueba que el repo existe, es privado y que la clave sirve.
export async function connect(cfg) {
  const r = await gh(cfg, repoPath(cfg, ''));
  if (!r.ok) throw await fail(r);
  const j = await r.json();
  if (!j.private) throw new GhError(0, 'Ese repo es público: tus datos quedarían a la vista. Usa uno privado.');
  return { ...cfg, branch: j.default_branch || 'main' };
}

// Baja la copia del repo, la fusiona con la del teléfono y sube el resultado si cambió.
let running = null;
export function syncNow(getState, setState) { if (!running) running = doSync(getState, setState, 0).finally(() => { running = null; }); return running; }
async function doSync(getState, setState, tries) {
  const cfg = getCfg();
  if (!cfg?.token) return { skip: 'nocfg' };
  if (!navigator.onLine) return { skip: 'offline' };
  const remote = await getFile(cfg, 'registro.json');
  let merged = getState();
  if (remote) { let rs = null; try { rs = JSON.parse(remote.text); } catch (e) { } if (rs && rs.v === 1) merged = merge(merged, rs); }
  const text = canon(merged);
  setState(merged);
  if (!remote || remote.text !== text) {
    try { await putFile(cfg, 'registro.json', text, remote?.sha, 'Registro ' + new Date().toLocaleString('es')); }
    catch (e) { if ((e.status === 409 || e.status === 422) && tries < 2) return doSync(getState, setState, tries + 1); throw e; }
  }
  return { ok: true, at: Date.now() };
}

// Avisos: claves VAPID creadas en el teléfono, suscripción push y flujo de GitHub Actions en el repo privado.
export const avisosOn = () => localStorage.getItem('mr-avisos') === '1';
async function genVapid() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('raw', kp.publicKey), jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return { vapidPublic: b64u(pub), vapidPrivate: jwk.d };
}
export async function enableAvisos() {
  const cfg = getCfg();
  if (!cfg?.token) throw new GhError(0, 'Primero conecta la sincronización.');
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new GhError(0, 'Este navegador no permite avisos. Abre la app instalada desde Chrome.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new GhError(0, 'Las notificaciones están bloqueadas. Actívalas para esta app en los ajustes del teléfono y vuelve a intentarlo.');
  const reg = await navigator.serviceWorker.ready;
  const cur = await getFile(cfg, 'avisos/push.json');
  let pj = null; try { pj = cur ? JSON.parse(cur.text) : null; } catch (e) { }
  if (!pj?.vapidPublic || !pj.vapidPrivate) pj = { ...(await genVapid()) };
  pj.subject = location.origin + location.pathname.replace(/[^/]*$/, '');
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options?.applicationServerKey && b64u(sub.options.applicationServerKey) !== pj.vapidPublic) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(pj.vapidPublic) });
  pj.subscription = sub.toJSON(); pj.updatedAt = Date.now();
  await putFile(cfg, 'avisos/push.json', JSON.stringify(pj, null, 1), cur?.sha, 'Avisos: suscripción del teléfono');
  for (const [src, dst] of [['plantillas/avisos.mjs', 'avisos/avisos.mjs'], ['plantillas/avisos.yml', '.github/workflows/avisos.yml']]) {
    const txt = await (await fetch(src, { cache: 'no-cache' })).text();
    const old = await getFile(cfg, dst);
    if (!old || old.text !== txt) {
      try { await putFile(cfg, dst, txt, old?.sha, 'Avisos: ' + dst); }
      catch (e) { if (dst.startsWith('.github') && (e.status === 403 || e.status === 404)) throw new GhError(403, 'Tu clave necesita también el permiso «Workflows: Read and write». Edítala en GitHub y vuelve a activar los avisos.'); throw e; }
    }
  }
  localStorage.setItem('mr-avisos', '1');
  return true;
}
// Aviso de prueba: lanza el flujo al momento si la clave tiene permiso de Actions; si no, sale en la siguiente vuelta horaria.
export async function testAviso() {
  const cfg = getCfg(); if (!cfg?.token) throw new GhError(0, 'Primero conecta la sincronización.');
  const r = await gh(cfg, repoPath(cfg, '/actions/workflows/avisos.yml/dispatches'), { method: 'POST', body: JSON.stringify({ ref: cfg.branch || 'main' }) });
  if (r.status === 204) return 'now';
  const cur = await getFile(cfg, 'avisos/push.json'); if (!cur) throw new GhError(0, 'Activa primero los avisos.');
  const pj = JSON.parse(cur.text); pj.testAt = Date.now();
  await putFile(cfg, 'avisos/push.json', JSON.stringify(pj, null, 1), cur.sha, 'Avisos: pedir aviso de prueba');
  return 'hour';
}
export async function disableAvisos() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) { }
  const cfg = getCfg();
  if (cfg?.token) { const cur = await getFile(cfg, 'avisos/push.json'); if (cur) { const pj = JSON.parse(cur.text); delete pj.subscription; await putFile(cfg, 'avisos/push.json', JSON.stringify(pj, null, 1), cur.sha, 'Avisos: desactivados'); } }
  localStorage.removeItem('mr-avisos');
}
// Si el teléfono renovó la suscripción, la actualiza en el repo.
export async function refreshSubscription() {
  if (!avisosOn()) return;
  const cfg = getCfg(); if (!cfg?.token || !navigator.onLine) return;
  const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
  const cur = await getFile(cfg, 'avisos/push.json'); if (!cur) return;
  const pj = JSON.parse(cur.text);
  if (!sub) { if (Notification.permission === 'granted' && pj.vapidPublic) { const ns = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(pj.vapidPublic) }); pj.subscription = ns.toJSON(); } else return; }
  else if (pj.subscription?.endpoint === sub.endpoint) return;
  else pj.subscription = sub.toJSON();
  pj.updatedAt = Date.now();
  await putFile(cfg, 'avisos/push.json', JSON.stringify(pj, null, 1), cur.sha, 'Avisos: suscripción renovada');
}
