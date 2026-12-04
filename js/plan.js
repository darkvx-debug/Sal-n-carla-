// Plan de la Fase 1: escalones, calibración y semana tipo (mismo contenido que el documento del plan)
const ISOCUE = 'Si el dolor pasa de 3/10, baja el esfuerzo.';

export const LINES = {
  I1: { n: 'Flexión isométrica', min: 7, iso: true, lv: [
    { id: 'I1-1', th: 0, ph: 90, g: '', pr: 'w', e: 3, s: 30, t: 'iso', sets: 5, dose: '5 × 30 s', m: 'Esfuerzo 3/10, codo a 90°, brazo pegado al cuerpo' },
    { id: 'I1-2', th: 0, ph: 90, g: '', pr: 'w', e: 5, s: 30, t: 'iso', sets: 5, dose: '5 × 30 s', m: 'Esfuerzo 5/10, codo a 90°, brazo pegado al cuerpo' },
    { id: 'I1-3', th: 0, ph: 90, g: '', pr: 'w', e: 5, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 5/10, codo a 90°, brazo pegado al cuerpo' },
    { id: 'I1-4', th: 30, ph: 0, g: 't', pr: 't', e: 3, s: 30, t: 'iso', sets: 5, dose: '5 × 30 s', m: 'Esfuerzo 3/10, codo recto, pulgar arriba, brazo a 30°' },
    { id: 'I1-5', th: 30, ph: 0, g: 't', pr: 't', e: 5, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 5/10, codo recto, pulgar arriba, brazo a 30°' },
    { id: 'I1-6', th: 60, ph: 0, g: 'p', pr: 'b', e: 5, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 5/10, codo recto, palma arriba, brazo a 60°' },
    { id: 'I1-7', th: 90, ph: 0, g: 'p', pr: 'b', e: 5, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 5/10, codo recto, palma arriba, brazo a 90°' },
    { id: 'I1-8', th: 90, ph: 0, g: 'p', pr: 'b', e: 7, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 7/10, codo recto, palma arriba, brazo a 90°' }],
    cu: L => [L.pr === 'w' ? 'Empuja el puño contra la pared sin mover el brazo; el hombro, abajo.' : L.pr === 't' ? 'Empuja hacia arriba contra la parte de abajo de una mesa alta o una barra fija; el brazo no se mueve.' : 'Empuja hacia arriba con la palma contra la barra de la máquina Smith, puesta a la altura del ángulo.', ISOCUE] },
  I2: { n: 'Rotación interna isométrica', min: 7, iso: true, lv: [
    { id: 'I2-1', e: 3, s: 30, t: 'iso', sets: 5, dose: '5 × 30 s', m: 'Esfuerzo 3/10' },
    { id: 'I2-2', e: 5, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 5/10' },
    { id: 'I2-3', e: 7, s: 45, t: 'iso', sets: 5, dose: '5 × 45 s', m: 'Esfuerzo 7/10' }],
    cu: ['Codo a 90° pegado al cuerpo, con una toalla doblada entre el codo y el costado.', 'Empuja la palma contra el marco de la puerta, hacia el ombligo, sin mover el brazo.', ISOCUE] },
  B: { n: 'Elevación frontal', min: 8, lv: [
    { id: 'B0', seat: 1, t: 'reps', sets: 3, reps: 15, kg: 0, rng: 'deslizando', dose: '3 × 15', m: 'Sentado, deslizando una toalla por la mesa' },
    { id: 'B1', mx: 45, ph: 90, g: 't', kg: 0, t: 'reps', sets: 3, reps: 15, rng: '0–45°', dose: '3 × 15', m: 'Codo a 90°, pulgar arriba, de 0 a 45°, sin peso' },
    { id: 'B2', mx: 60, ph: 90, g: 't', kg: .5, t: 'reps', sets: 3, reps: 15, rng: '0–60°', dose: '3 × 15', m: 'Codo a 90°, pulgar arriba, de 0 a 60°, 0,5 kg' },
    { id: 'B3', mx: 60, ph: 0, g: 't', kg: 0, t: 'reps', sets: 3, reps: 15, rng: '0–60°', dose: '3 × 15', m: 'Codo recto, pulgar arriba, de 0 a 60°, sin peso' },
    { id: 'B4', mx: 60, ph: 0, g: 't', kg: .5, t: 'reps', sets: 3, reps: 15, rng: '0–60°', dose: '3 × 15', m: 'Codo recto, pulgar arriba, de 0 a 60°, 0,5 kg' },
    { id: 'B5', mx: 90, ph: 0, g: 't', kg: .5, t: 'reps', sets: 3, reps: 15, rng: '0–90°', dose: '3 × 15', m: 'Codo recto, pulgar arriba, de 0 a 90°, 0,5 kg' },
    { id: 'B6', mx: 90, ph: 0, g: 't', kg: 1, t: 'reps', sets: 3, reps: 15, rng: '0–90°', dose: '3 × 15', m: 'Codo recto, pulgar arriba, de 0 a 90°, 1 kg' },
    { id: 'B7', mx: 90, ph: 0, g: 'p', kg: 1, t: 'reps', sets: 3, reps: 15, rng: '0–90°', dose: '3 × 15', m: 'Codo recto, palma arriba, de 0 a 90°, 1 kg' },
    { id: 'B8', mx: 90, ph: 0, g: 'p', kg: 2, t: 'reps', sets: 3, reps: 12, rng: '0–90°', dose: '3 × 12', m: 'Codo recto, palma arriba, de 0 a 90°, 2 kg' },
    { id: 'B9', mx: 90, ph: 0, g: 'p', kg: 3, t: 'reps', sets: 3, reps: 10, rng: '0–90°', dose: '3 × 10', m: 'Codo recto, palma arriba, de 0 a 90°, 3 kg' }],
    cu: L => L.seat ? ['Desliza la toalla hacia delante sin cargar el peso del cuerpo en la mano.', 'Llega hasta donde sea cómodo y vuelve despacio.'] : ['Espalda y cabeza contra la pared: nada de impulso.', 'Sube solo hasta la marca de cinta en la pared.' + (L.kg === .5 ? ' 0,5 kg es una botella de medio litro.' : ''), '3 s subiendo, 1 s quieto y 3 s bajando.'] },
  A: { n: 'Curl con el brazo elevado', min: 6, lv: [
    { id: 'A1', v: 'pie', t: 'reps', sets: 3, reps: 12, kg: null, dose: 'Tu curl de siempre', m: 'De pie, brazo pegado al cuerpo' },
    { id: 'A2', v: 'scott', t: 'reps', sets: 3, reps: 12, kg: null, dose: '3 × 12', m: 'Banco Scott, 50 % del peso de tu curl normal' },
    { id: 'A3', v: 'scott', t: 'reps', sets: 3, reps: 12, kg: null, dose: '3 × 12', m: 'Banco Scott, 70 % del peso de tu curl normal' },
    { id: 'A4', v: 'polea', t: 'reps', sets: 3, reps: 12, kg: null, dose: '3 × 12', m: 'Polea a la altura del hombro, brazo al frente a 90°, 50 % de tu curl' },
    { id: 'A5', v: 'polea', t: 'reps', sets: 3, reps: 12, kg: null, dose: '3 × 12', m: 'Polea a la altura del hombro, brazo al frente a 90°, 70 % de tu curl' }],
    cu: L => L.v === 'scott' ? ['Axila apoyada arriba del banco y el brazo pegado al cojín.', 'Baja en 3 s sin dejar caer el peso al final.'] : L.v === 'polea' ? ['De frente a la polea: el codo se queda quieto a la altura del hombro.', 'Lleva la mano hacia la frente y baja en 3 s.'] : ['El que ya haces, mientras no te deje dolor al día siguiente.'] },
  C: { n: 'Supinación', min: 7, lv: [
    { id: 'C1', v: 's', lev: 0, t: 'reps', sets: 3, reps: 15, kg: null, dose: '3 × 15', m: 'Sentado, agarre cerca del peso (palanca corta)' },
    { id: 'C2', v: 's', lev: 1, t: 'reps', sets: 3, reps: 15, kg: null, dose: '3 × 15', m: 'Sentado, agarre lejos del peso (palanca larga)' },
    { id: 'C3', v: 'p', lev: 1, t: 'reps', sets: 3, reps: 15, kg: null, dose: '3 × 15', m: 'De pie, brazo al frente a 45° y codo a 90°, palanca larga' }],
    cu: L => [L.v === 'p' ? 'Codo a 90° y brazo al frente a 45°: el codo no se mueve.' : 'Antebrazo apoyado en el muslo y codo a 90°.', 'Gira solo el antebrazo, de palma abajo a palma arriba: 3 s en cada sentido.', 'Con un martillo, o una mancuerna cargada en un solo extremo.'] },
  D: { n: 'Rotaciones con banda', min: 6, lv: [
    { id: 'D1', t: 'rot', ir: [3, 15], er: [2, 15], dose: '3 × 15 + 2 × 15', m: 'Interna con banda ligera, luego externa con banda ligera' },
    { id: 'D2', t: 'rot', ir: [3, 15], er: [2, 15], dose: '3 × 15 + 2 × 15', m: 'Interna y externa con banda media' },
    { id: 'D3', pul: 1, t: 'rot', ir: [3, 12], er: [2, 15], dose: '3 × 12 + 2 × 15', m: 'Interna en polea, externa con banda media' }],
    cu: ['Toalla entre el codo y el costado: el codo no se separa del cuerpo.', '2 s de ida, 1 s de pausa y 2 s de vuelta.', 'La externa es solo mantenimiento.'] },
  E: { n: 'Empuje en la pared', min: 4, lv: [
    { id: 'E1', v: 'iso', e: 3, s: 30, t: 'iso', sets: 5, dose: '5 × 30 s', m: 'Isométrico, esfuerzo 3/10; con 2 verdes, 5/10' },
    { id: 'E2', v: 'half', t: 'reps', sets: 3, reps: 12, dose: '3 × 12', m: 'Flexión en la pared, media bajada' },
    { id: 'E3', v: 'full', t: 'reps', sets: 3, reps: 15, dose: '3 × 15', m: 'Flexión en la pared, bajada completa' },
    { id: 'E4', v: 'bar', t: 'reps', sets: 3, reps: 10, dose: '3 × 10', m: 'Flexión inclinada en la barra de la máquina Smith a la altura del pecho, media bajada' }],
    cu: L => L.v === 'iso' ? ['Brazos rectos a la altura del hombro y cuerpo recto de talones a cabeza.', 'Empuja sin llevar los hombros del todo hacia delante.'] : L.v === 'half' ? ['Baja hasta que los codos lleguen a la línea del cuerpo, no más.', 'Cuerpo recto: la cadera no se queda atrás.'] : L.v === 'full' ? ['Baja hasta que el pecho quede cerca de la pared.', 'Cuerpo recto de talones a cabeza.'] : ['Media bajada y cuerpo recto.'] }
};

export const cues = (k, L) => { const c = LINES[k].cu; return typeof c === 'function' ? c(L) : c; };
export const ENTRY = { I1: 0, I2: 0, B: 1, A: 1, C: 0, D: 0, E: 0 };
export const ORDER = ['B', 'A', 'C', 'D', 'E'];
export const ISO = ['I1', 'I2'];
export const ADDN = { B: 'la elevación frontal (B1)', A: 'el curl en banco Scott (A2)', C: 'la supinación (C1)', D: 'las rotaciones con banda (D1)', E: 'el empuje en la pared (E1)' };
export const SHORT = { I1: 'Flexión isom.', I2: 'Rot. interna isom.', B: 'Elevación', A: 'Curl', C: 'Supinación', D: 'Rotaciones', E: 'Empuje' };

export const CAL = [
  { iso: 1, lines: [], tag: 'isométricos', note: 'Empiezas: solo isométricos suaves y la prueba de cada mañana.' },
  { iso: 1, lines: [], tag: 'isométricos', note: 'Igual que ayer.' },
  { iso: 1, lines: [], tag: 'isométricos', note: 'Hoy terminas de sacar tu base con la prueba 2 de esta mañana.' },
  { iso: 1, lines: ['B'], add: 'B', tag: '+ B' },
  { iso: 1, lines: [], tag: 'isométricos', note: 'Solo isométricos. El semáforo de esta mañana te dice si la línea B se queda como está.' },
  { iso: 1, lines: ['B', 'A'], add: 'A', tag: '+ A' },
  { iso: 0, lines: [], tag: 'descanso', note: 'Descanso de isométricos: solo la prueba de la mañana.' },
  { iso: 1, lines: ['B', 'A', 'C'], add: 'C', tag: '+ C' },
  { iso: 1, lines: [], tag: 'isométricos', note: 'Solo isométricos.' },
  { iso: 1, lines: ['B', 'A', 'C', 'D'], add: 'D', tag: '+ D' },
  { iso: 1, lines: [], tag: 'isométricos', note: 'Solo isométricos.' },
  { iso: 1, lines: ['B', 'A', 'C', 'D', 'E'], add: 'E', tag: '+ E', end: 1 }];

const FULL = 'Sesión completa, cada línea en su escalón.';
export const WEEK = [
  { d: 'Lun', long: 'lunes', s: 'completo', iso: 1, lines: ORDER, note: FULL },
  { d: 'Mar', long: 'martes', s: 'isométricos', iso: 1, lines: [], note: 'Solo isométricos.' },
  { d: 'Mié', long: 'miércoles', s: 'completo', iso: 1, lines: ORDER, note: FULL },
  { d: 'Jue', long: 'jueves', s: 'isométricos', iso: 1, lines: [], note: 'Solo isométricos.' },
  { d: 'Vie', long: 'viernes', s: 'completo', iso: 1, lines: ORDER, note: FULL },
  { d: 'Sáb', long: 'sábado', s: 'isométricos', iso: 1, lines: [], note: 'Solo isométricos.' },
  { d: 'Dom', long: 'domingo', s: 'descanso', iso: 0, lines: [], note: 'Descanso del hombro. La app recalcula hoy tu base con la media de la semana.' }];

export const DOC_URL = 'https://claude.ai/artifact/MEjZERg1ZaDPXzptSvfRnn';
