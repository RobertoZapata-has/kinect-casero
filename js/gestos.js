// Lee los 33 puntos del cuerpo y saca gestos: sentadilla, carga, disparo, salto, manos arriba.
// Puntos de MediaPipe: 0 nariz, 11/12 hombros, 13/14 codos, 15/16 muñecas, 23/24 caderas,
// 25/26 rodillas, 27/28 tobillos.

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
function angulo(a, b, c) {
  const ab = { x: a.x - b.x, y: a.y - b.y }, cb = { x: c.x - b.x, y: c.y - b.y };
  const d = (ab.x * cb.x + ab.y * cb.y) / ((Math.hypot(ab.x, ab.y) * Math.hypot(cb.x, cb.y)) || 1);
  return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI;
}

export class Gestos {
  constructor() { this.reiniciar(); }

  reiniciar() {
    this.base = null;       // cómo estás parado normalmente
    this.carga = 0;         // 0..1
    this.enSentadilla = false;
    this.repes = 0;
    this.saltoT = 0;        // tiempo que queda de "en el aire"
    this.manosArribaT = 0;  // segundos con las dos manos arriba
    this.enfriar = 0;
    this.caderaAnt = null;
    this.estado = { ok: false };
  }

  actualizar(L, aspecto, dt) {
    this.saltoT = Math.max(0, this.saltoT - dt);
    this.enfriar = Math.max(0, this.enfriar - dt);
    const ev = { disparo: null, salto: false, repe: false };
    if (!L) {
      this.carga = Math.max(0, this.carga - dt * 0.5);
      this.manosArribaT = 0;
      this.estado = { ok: false, carga: this.carga, ...ev };
      return this.estado;
    }
    const P = i => ({ x: L[i].x * aspecto, y: L[i].y, v: L[i].v });
    const hi = P(11), hd = P(12), ci = P(23), cd = P(24);
    if (Math.min(hi.v, hd.v, ci.v, cd.v) < 0.35) {
      this.manosArribaT = 0;
      this.estado = { ok: false, carga: this.carga, ...ev };
      return this.estado;
    }
    const hom = medio(hi, hd), cad = medio(ci, cd);
    const torso = dist(hom, cad) || 0.2;
    const ri = P(25), rd = P(26), ti = P(27), td = P(28);
    const piernas = Math.min(ri.v, rd.v, ti.v, td.v) > 0.4;
    const rodilla = piernas ? (angulo(ci, ri, ti) + angulo(cd, rd, td)) / 2 : null;
    const tobY = piernas ? (ti.y + td.y) / 2 : null;

    if (!this.base) this.base = { caderaY: cad.y, torso, tobY };
    const b = this.base;
    const parado = rodilla === null ? true : rodilla > 158;
    const cerca = Math.abs(cad.y - b.caderaY) < 0.3 * b.torso;
    if (parado && this.saltoT <= 0 && cerca) {
      const k = Math.min(1, dt * 1.5);
      b.caderaY += (cad.y - b.caderaY) * k;
      b.torso += (torso - b.torso) * k;
      if (tobY !== null) b.tobY = b.tobY === null ? tobY : b.tobY + (tobY - b.tobY) * k;
    } else if (parado && !cerca && this.saltoT <= 0) {
      // te moviste de lugar (más cerca o más lejos de la cámara): se acomoda despacio
      const k = Math.min(1, dt * 0.4);
      b.caderaY += (cad.y - b.caderaY) * k;
      b.torso += (torso - b.torso) * k;
    }

    const bajada = (cad.y - b.caderaY) / b.torso;           // + cuando bajás
    const sentadilla = rodilla !== null ? (rodilla < 130 || bajada > 0.4) : bajada > 0.4;
    if (this.enSentadilla && !sentadilla && bajada < 0.2) { this.repes++; ev.repe = true; }
    if (sentadilla) this.enSentadilla = true; else if (bajada < 0.2) this.enSentadilla = false;

    // salto: la cadera sube rápido por encima de lo normal
    const vel = this.caderaAnt === null ? 0 : (this.caderaAnt - cad.y) / b.torso / Math.max(dt, 1e-3);
    this.caderaAnt = cad.y;
    const subida = -bajada;
    const piesArriba = tobY === null || b.tobY === null || (b.tobY - tobY) / b.torso > 0.08;
    if (subida > 0.16 && vel > 0.6 && piesArriba && this.saltoT <= 0) {
      this.saltoT = 0.65; ev.salto = true;
    }

    // manos
    const mi = P(15), md = P(16), nariz = P(0);
    const manosVis = Math.min(mi.v, md.v) > 0.3;
    const juntas = manosVis && dist(mi, md) / b.torso < 0.5;
    const manosY = ((mi.y + md.y) / 2 - hom.y) / b.torso;   // 0 = hombros, 1 = cadera
    if (juntas && sentadilla) this.carga = Math.min(1, this.carga + dt * 0.42);
    else if (!juntas) this.carga = Math.max(0, this.carga - dt * 0.12);
    if (this.carga >= 0.2 && juntas && !sentadilla && manosY < 0.55 && this.enfriar <= 0) {
      ev.disparo = { poder: this.carga };
      this.carga = 0; this.enfriar = 0.8;
    }

    const arriba = manosVis && mi.y < nariz.y - 0.1 * b.torso && md.y < nariz.y - 0.1 * b.torso;
    this.manosArribaT = arriba ? this.manosArribaT + dt : 0;

    this.estado = {
      ok: true, piernas, sentadilla, juntas, carga: this.carga, repes: this.repes,
      enAire: this.saltoT > 0, manosArribaT: this.manosArribaT, base: b, ...ev
    };
    return this.estado;
  }
}
