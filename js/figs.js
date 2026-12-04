// Muñecos animados de cada ejercicio (SVG 320 × 240). Mismos dibujos que la página de la Fase 1.
const R = Math.PI / 180, L1 = 46, L2 = 42;
const f = n => (+n).toFixed(1);
const ln = (a, b, c) => `<line class="${c}" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`;
const ci = (p, r, c) => `<circle class="${c}" cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}"/>`;
const tx = (x, y, s, c, a) => `<text class="${c || 'lb'}" x="${f(x)}" y="${f(y)}"${a ? ` text-anchor="${a}"` : ''}>${s}</text>`;
const ad = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const dv = a => [Math.cos(a), Math.sin(a)];
const ease = x => x * x * (3 - 2 * x);
const FLOOR = `<line class="fl" x1="6" y1="219.5" x2="314" y2="219.5"/>`;

function cyc(t, up, hold, down, rest, lab) {
  const T = up + hold + down + rest; let u = ((t % T) + T) % T;
  if (u < up) return { p: ease(u / up), ph: lab[0], sec: up, k: u / up }; u -= up;
  if (u < hold) return { p: 1, ph: lab[1], sec: hold, k: u / hold }; u -= hold;
  if (u < down) return { p: 1 - ease(u / down), ph: lab[2], sec: down, k: u / down };
  return { p: 0, ph: lab[3], sec: 0, k: 0 };
}
const UP = ['Sube', 'Arriba', 'Baja', ''];
function phase(c, x = 12, y = 22) { return tx(x, y, c.ph ? c.ph + (c.sec ? ' · ' + c.sec + ' s' : '') : '', 'ph') + `<rect class="pb0" x="${x}" y="${y + 6}" width="72" height="4" rx="2"/><rect class="pb" x="${x}" y="${y + 6}" width="${f(72 * c.k)}" height="4" rx="2"/>`; }
function iso(t, e, s, x = 12, y = 22) { let o = tx(x, y, 'Empuja · ' + s + ' s', 'ph'); for (let i = 0; i < 10; i++) o += `<rect class="${i < e ? 'ef1' : 'ef0'}" x="${x + i * 8}" y="${y + 7}" width="6" height="9" rx="1.5"/>`; return o + tx(x + 84, y + 16, e + '/10', 'lb'); }

function stand(x) { const S = [x, 62], Hd = [x + 2, 39];
  return { S, s: ln([x - 6, 215], [x - 4, 170], 'far') + ln([x - 4, 170], [x - 1, 125], 'far') + ln([x - 4, 64], [x - 8, 107], 'far') + ln([x - 8, 107], [x - 6, 147], 'far') + ln([x, 215], [x + 1, 170], 'lim') + ln([x + 1, 170], [x, 125], 'lim') + ln([x, 215], [x + 12, 215], 'lim') + ln([x, 54], [x, 125], 'tor') + ci(Hd, 12, 'hd') + ci([x + 8, 37], 2, 'ey') }; }
function seat(x, le = 0) { const Hp = [x, 168], u = [Math.sin(le * R), -Math.cos(le * R)], fw = [Math.cos(le * R), Math.sin(le * R)], S = ad(Hp, u, 64), N = ad(Hp, u, 72), Hd = ad(Hp, u, 87), K = [x + 46, 168], F = [x + 46, 215];
  return { S, s: `<rect class="pr" x="${x - 24}" y="173" width="46" height="6" rx="2"/>` + ln([x - 20, 179], [x - 20, 218], 'prl') + ln([x + 18, 179], [x + 18, 218], 'prl') + ln([x - 3, 165], [x + 41, 164], 'far') + ln([x + 41, 164], [x + 41, 215], 'far') + ln(Hp, K, 'lim') + ln(K, F, 'lim') + ln(F, [F[0] + 12, 215], 'lim') + ln(N, Hp, 'tor') + ci(Hd, 12, 'hd') + ci(ad(ad(Hd, fw, 6), u, 2), 2, 'ey') }; }
function lean(F, b) { const u = [Math.sin(b), -Math.cos(b)], fw = [Math.cos(b), Math.sin(b)], Hp = ad(F, u, 95), N = ad(F, u, 168), S = ad(F, u, 160), Hd = ad(F, u, 184);
  return { S, s: ln([F[0] - 8, F[1]], ad(Hp, [-4, 3]), 'far') + ln(F, Hp, 'lim') + ln(F, [F[0] + 12, F[1]], 'lim') + ln(N, Hp, 'tor') + ci(Hd, 12, 'hd') + ci(ad(ad(Hd, fw, 6), u, 2), 2, 'ey') }; }
function fk(S, th, ph) { const a = (90 - th) * R, E = ad(S, dv(a), L1), af = a - ph * R; return { E, H: ad(E, dv(af), L2), af }; }
function ik(S, H) { const dx = H[0] - S[0], dy = H[1] - S[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - .01), b = Math.atan2(dy, dx), A = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), E = ad(S, dv(b + A), L1); return { E, H, af: Math.atan2(H[1] - E[1], H[0] - E[0]) }; }
const arm = (S, E, H) => ln(S, E, 'arm') + ln(E, H, 'arm');
const ghost = (S, a) => ln(S, a.E, 'ga') + ln(a.E, a.H, 'ga');
function hand(H, af, g) { const pu = dv(af - Math.PI / 2), fw = dv(af); let s = '';
  if (g === 't') s += ln(ad(H, pu, 4), ad(H, pu, 11), 'th');
  if (g === 'p') { const a = ad(ad(H, fw, -7), pu, 7), b = ad(ad(H, fw, 7), pu, 7), c = ad(H, pu, 1); s += `<path class="th" d="M${f(a[0])} ${f(a[1])} Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}"/>`; }
  return s + ci(H, 6, 'hn'); }
function wt(H, af, kg, g) { if (!kg) return ''; const pu = dv(af - Math.PI / 2), fw = dv(af);
  if (kg < 1) return ln(ad(H, pu, -9), ad(H, pu, 13), 'bt');
  if (g === 'p') return ci(H, 10, 'pl');
  const a = ad(H, pu, -13), b = ad(H, pu, 13); return ln(a, b, 'dh') + ln(ad(a, fw, -5), ad(a, fw, 5), 'pt') + ln(ad(b, fw, -5), ad(b, fw, 5), 'pt'); }
function guide(S, deg, lab, len = 108) { const p = ad(S, dv((90 - deg) * R), len); return ln(S, p, 'gd') + (deg >= 90 ? tx(p[0] + 5, p[1] + 5, lab, 'gl') : tx(p[0] + 4, p[1] + 6, lab, 'gl')); }
function arw(p, d, len, t) { const o = .45 + .55 * (.5 + .5 * Math.sin(t * 5)), q = ad(p, d, len), n = [-d[1], d[0]], a = ad(ad(q, d, -9), n, 6), b = ad(ad(q, d, -9), n, -6), e = ad(q, d, -6);
  return `<g class="aw" opacity="${o.toFixed(2)}"><line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(e[0])}" y2="${f(e[1])}"/><path d="M${f(q[0])} ${f(q[1])} L${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}Z"/></g>`; }

// Prueba de la mañana: elevación palma arriba + dónde presionar
export function drawTest(t) { const c = cyc(t, 2.5, .8, 2.5, 1, ['Sube despacio', 'Arriba', 'Baja', '']), b = stand(56), a = fk(b.S, 90 * c.p, 0);
  let s = `<line class="fl" x1="6" y1="219.5" x2="152" y2="219.5"/>` + ln([20, 62], [152, 62], 'gd') + tx(12, 57, '90°', 'gl') + b.s + ghost(b.S, fk(b.S, 0, 0)) + ghost(b.S, fk(b.S, 90, 0)) + arm(b.S, a.E, a.H) + hand(a.H, a.af, 'p') + tx(12, 18, c.ph, 'ph');
  const k = .5 + .5 * Math.sin(t * 4);
  s += `<line class="dv" x1="160" y1="10" x2="160" y2="230"/><circle class="sil" cx="250" cy="42" r="16"/><path class="sl" d="M243 58 L243 98 M257 58 L257 98 M182 240 C182 196 184 150 194 130 C200 120 216 110 243 98 M257 98 C284 108 300 116 314 128 M214 168 C212 196 211 218 211 240"/>`;
  s += ci([201, 123], 3.5, 'hd') + `<circle class="tg" cx="209" cy="140" r="${f(6 + 3 * k)}"/>` + ln([300, 214], [232, 156], 'oth') + ln([232, 156], [217, 143], 'fg');
  return s + tx(170, 18, 'Presiona suave', 'ph') + ci([176, 203], 3.5, 'hd') + tx(186, 208, 'hueso de arriba') + `<circle class="tg" cx="176" cy="224" r="5"/>` + tx(186, 229, 'presiona aquí'); }

function dI1(L, t, o) { const b = stand(140), a = fk(b.S, L.th, L.ph), pu = dv(a.af - Math.PI / 2), fw = dv(a.af); let back = '', front = '';
  if (L.pr === 'w') back = `<rect class="wl" x="${f(a.H[0] + 7)}" y="8" width="14" height="211.5"/>`;
  else if (L.pr === 't') back = `<rect class="pr" x="${f(a.H[0] - 1)}" y="${f(a.H[1] - 15)}" width="${f(306 - a.H[0])}" height="7" rx="2"/>` + ln([300, a.H[1] - 8], [300, 218], 'prl');
  else { const bc = ad(a.H, pu, 12.5); back = ln([bc[0], 10], [bc[0], 219], 'rail'); front = ci(bc, 6, 'bar'); }
  const ar = L.pr === 'w' ? arw([a.E[0] + 6, a.E[1] - 16], [1, 0], 30, t) : arw(ad(ad(a.E, fw, 8), pu, 12), pu, 22, t);
  return FLOOR + back + b.s + arm(b.S, a.E, a.H) + front + hand(a.H, a.af, L.g) + ar + iso(t, o.eff ?? L.e, L.s); }

function topF(cx, cy) { return `<ellipse class="tb" cx="${cx}" cy="${cy}" rx="34" ry="12"/><path class="hd" d="M${cx - 5} ${cy - 9} L${cx} ${cy - 20} L${cx + 5} ${cy - 9}Z"/>` + ci([cx, cy - 1], 11, 'hdo'); }
function dI2(L, t, o) { const cx = 150, cy = 160, P = [cx + 42, cy + 2], H = [P[0], P[1] - 52];
  return `<rect class="dp" x="${f(H[0] - 16)}" y="${f(H[1] - 22)}" width="9" height="44" rx="2"/>` + topF(cx, cy) + `<rect class="tw" x="${cx + 31}" y="${cy - 6}" width="8" height="16" rx="2"/>` + ln(P, H, 'arm') + ci(P, 5, 'hn') + ci(H, 6, 'hn') + arw([H[0] + 36, H[1]], [-1, 0], 22, t)
    + tx(H[0] - 22, H[1] - 28, 'marco de la puerta', 'lb', 'end') + tx(cx + 48, cy + 30, 'toalla') + tx(cx, cy - 26, 'frente', 'lb', 'middle') + tx(12, 232, 'Vista desde arriba') + iso(t, o.eff ?? L.e, L.s); }

function dB0(t) { const c = cyc(t, 3, 1, 3, .8, ['Desliza', 'Quieto', 'Vuelve', '']), b = seat(95), H = [140 + 36 * c.p, 135], a = ik(b.S, H);
  return FLOOR + `<rect class="pr" x="122" y="141" width="186" height="6" rx="2"/>` + ln([298, 147], [298, 218], 'prl') + b.s + `<rect class="tw" x="${f(H[0] - 12)}" y="137" width="26" height="4" rx="1.5"/>` + arm(b.S, a.E, H) + ci(H, 6, 'hn') + phase(c); }
function dB(L, t) { if (L.seat) return dB0(t);
  const c = cyc(t, 3, 1, 3, .8, UP), b = stand(110), a = fk(b.S, L.mx * c.p, L.ph);
  return `<rect class="wl" x="84" y="8" width="14" height="211.5"/>` + FLOOR + guide(b.S, L.mx, L.mx + '°') + b.s + ghost(b.S, fk(b.S, 0, L.ph)) + ghost(b.S, fk(b.S, L.mx, L.ph)) + arm(b.S, a.E, a.H) + wt(a.H, a.af, L.kg, L.g) + hand(a.H, a.af, L.g) + phase(c); }

function dA(L, t) { const c = cyc(t, 3, 1, 3, .8, UP);
  if (L.v === 'scott') { const b = seat(90), th = 45, u = dv((90 - th) * R), dn = [-.7071, .7071], q = (m, o) => ad(ad(b.S, u, m), dn, o), A1 = q(10, 5), B1 = q(54, 5), C1 = q(54, 17), D1 = q(10, 17), pf = q(40, 17), a = fk(b.S, th, 20 + 105 * c.p);
    return FLOOR + ln(pf, [pf[0], 216], 'ped') + ln([pf[0] - 16, 217], [pf[0] + 16, 217], 'ped') + b.s + `<path class="pr" d="M${f(A1[0])} ${f(A1[1])} L${f(B1[0])} ${f(B1[1])} L${f(C1[0])} ${f(C1[1])} L${f(D1[0])} ${f(D1[1])}Z"/>` + ghost(b.S, fk(b.S, th, 20)) + ghost(b.S, fk(b.S, th, 125)) + arm(b.S, a.E, a.H) + wt(a.H, a.af, 2, 'p') + hand(a.H, a.af, 'p') + phase(c); }
  if (L.v === 'polea') { const b = stand(100), a = fk(b.S, 90, 10 + 110 * c.p), P = [284, 62];
    return FLOOR + `<rect class="col" x="284" y="14" width="16" height="205" rx="3"/>` + ln(P, a.H, 'cab') + ci(P, 7, 'pul') + b.s + ghost(b.S, fk(b.S, 90, 10)) + ghost(b.S, fk(b.S, 90, 120)) + arm(b.S, a.E, a.H) + hand(a.H, a.af, 'p') + phase(c); }
  const b = stand(120), a = fk(b.S, 0, 10 + 120 * c.p);
  return FLOOR + b.s + ghost(b.S, fk(b.S, 0, 10)) + ghost(b.S, fk(b.S, 0, 130)) + arm(b.S, a.E, a.H) + wt(a.H, a.af, 2, 'p') + hand(a.H, a.af, 'p') + phase(c); }

function dC(L, t) { const c = cyc(t, 3, 1, 3, .8, ['Gira', 'Quieto', 'Vuelve', '']), lv = L.lev ? 36 : 14, tl = L.lev ? 6 : 24; let b, a;
  if (L.v === 'p') { b = stand(40); a = fk(b.S, 45, 90); } else { b = seat(34, 25); a = fk(b.S, 0, 90); }
  const pu = dv(a.af - Math.PI / 2), fw = dv(a.af), he = ad(a.H, pu, lv);
  let s = `<line class="fl" x1="6" y1="219.5" x2="150" y2="219.5"/>` + b.s + arm(b.S, a.E, a.H) + ln(ad(a.H, pu, -tl), he, 'hh') + ln(ad(he, fw, -9), ad(he, fw, 9), 'pt') + ci(a.H, 6, 'hn');
  const C = [240, 128], w = (-90 + 180 * c.p) * R, d = [Math.sin(w), -Math.cos(w)], n = [-d[1], d[0]], hl = lv + 10, rr = hl + 12, E2 = ad(C, d, hl);
  s += `<line class="dv" x1="160" y1="10" x2="160" y2="230"/><path class="arc" d="M${C[0] - rr} ${C[1]} A${rr} ${rr} 0 0 1 ${C[0] + rr} ${C[1]}"/>` + ln(ad(C, d, -tl - 6), E2, 'hh') + ln(ad(E2, n, -11), ad(E2, n, 11), 'pt') + ci(C, 15, 'hn');
  return s + tx(166, C[1] + 34, '← palma abajo') + tx(314, C[1] + 56, 'palma arriba →', 'lb', 'end') + tx(170, 226, 'Vista desde el codo') + phase(c, 170, 22); }

function rotP(cx, inw, c, L) { const cy = 165, P = [cx + 40, cy + 2], ps = (inw ? 30 - 92 * c.p : -50 + 88 * c.p) * R, H = ad(P, [Math.sin(ps), -Math.cos(ps)], 46), A = inw ? [cx + 70, cy - 78] : [cx - 68, cy - 78];
  let s = topF(cx, cy) + `<rect class="tw" x="${cx + 29}" y="${cy - 6}" width="8" height="16" rx="2"/>`;
  s += (inw && L.pul) ? ln(A, H, 'cab') + ci(A, 7, 'pul') : `<rect class="dp" x="${A[0] - 5}" y="${A[1] - 5}" width="10" height="10" rx="2"/>` + ln(A, H, 'band');
  return s + ln(P, H, 'arm') + ci(P, 5, 'hn') + ci(H, 6, 'hn') + tx(cx - 68, 212, inw ? 'Rotación interna' : 'Rotación externa'); }
function dD(L, t) { const c = cyc(t, 2, 1, 2, .8, ['Ida', 'Pausa', 'Vuelta', '']);
  return rotP(80, 1, c, L) + `<line class="dv" x1="160" y1="10" x2="160" y2="230"/>` + rotP(240, 0, c, L) + phase(c) + tx(12, 232, 'Vista desde arriba'); }

const EW = { W: [255, 102], F: [90, 215] }, EB = { W: [242, 110], F: [52, 215] };
function solveB(F, W, d) { const bc = Math.atan2(W[0] - F[0], F[1] - W[1]); let best = 0, be = 1e9; for (let b = 0; b <= bc; b += .002) { const S = ad(F, [Math.sin(b), -Math.cos(b)], 160), e = Math.abs(Math.hypot(W[0] - S[0], W[1] - S[1]) - d); if (e < be) { be = e; best = b; } } return best; }
let BB;
function bets() { if (!BB) BB = { i: solveB(EW.F, EW.W, 87.6), w0: solveB(EW.F, EW.W, 86.5), wh: solveB(EW.F, EW.W, 73), wf: solveB(EW.F, EW.W, 60), b0: solveB(EB.F, EB.W, 86.5), bh: solveB(EB.F, EB.W, 73) }; return BB; }
function dE(L, t, o) { const Z = bets(), bar = L.v === 'bar', G = bar ? EB : EW, wall = `<rect class="wl" x="${G.W[0] + 7}" y="8" width="14" height="211.5"/>`;
  if (L.v === 'iso') { const b = lean(G.F, Z.i), a = ik(b.S, G.W); return FLOOR + wall + b.s + arm(b.S, a.E, a.H) + ci(a.H, 6, 'hn') + arw([a.E[0] - 2, a.E[1] - 18], [1, 0], 26, t) + iso(t, o.eff ?? L.e, 30); }
  const c = cyc(t, 3, 1, 3, .8, ['Baja', 'Abajo', 'Sube', '']), b0 = bar ? Z.b0 : Z.w0, b1 = bar ? Z.bh : (L.v === 'full' ? Z.wf : Z.wh), b = lean(G.F, b0 + (b1 - b0) * c.p), a = ik(b.S, G.W);
  return FLOOR + (bar ? ln([G.W[0] + 3, 14], [G.W[0] + 3, 218], 'rail') : wall) + b.s + arm(b.S, a.E, a.H) + ci(a.H, 6, 'hn') + (bar ? ci(G.W, 4.5, 'bar') : '') + phase(c); }

const FN = { I1: dI1, I2: dI2, B: dB, A: dA, C: dC, D: dD, E: dE };
export function drawFig(k, L, t, o = {}) { return FN[k](L, t, o); }
