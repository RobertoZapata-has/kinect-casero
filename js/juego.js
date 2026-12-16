// El juego que se ve en la tele: el muñeco te copia y, si querés, arranca el desafío de las rocas.
import { Gestos } from './gestos.js';
import * as D from './dibujo.js';
import { sfx } from './sonido.js';

const SUELO = 0.84;   // altura del piso (en unidades de alto de pantalla)
const U = 0.14;       // largo del torso del muñeco
const MONTANAS = (() => {
  const m = []; let x = -0.02, s = 3;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  while (x < 1.05) { m.push([x, 0.35 + r() * 0.65]); x += 0.05 + r() * 0.05; }
  return m;
})();

export class Jugador {
  constructor(slot) {
    this.slot = slot;
    this.color = D.COLORES[slot % D.COLORES.length];
    this.nombre = `JUGADOR ${slot + 1}`;
    this.L = null; this.aspecto = 0.75; this.ultimo = 0;
    this.gestos = new Gestos();
    this.mundo = new Mundo(this);
    this.porSeg = 0; this._n = 0; this._t0 = performance.now();
  }
  recibir(L, aspecto) {
    if (L && this.L && this.L.length === L.length) {
      const a = 0.6;
      this.L = L.map((p, i) => ({ x: this.L[i].x + (p.x - this.L[i].x) * a, y: this.L[i].y + (p.y - this.L[i].y) * a, v: p.v }));
    } else this.L = L;
    if (aspecto) this.aspecto = aspecto;
    this.ultimo = performance.now();
    this._n++;
    const ahora = performance.now();
    if (ahora - this._t0 > 1000) { this.porSeg = this._n; this._n = 0; this._t0 = ahora; }
  }
  paso(dt, t) {
    if (performance.now() - this.ultimo > 1000) this.L = null;
    const g = this.gestos.actualizar(this.L, this.aspecto, dt);
    this.mundo.paso(dt, t, g);
  }
}

class Mundo {
  constructor(j) { this.j = j; this.estado = 'espejo'; this.ancho = 16 / 9; this.reiniciar(); this.textos = []; this.partes = []; }

  reiniciar() {
    this.vidas = 3; this.puntos = 0; this.cosas = []; this.tj = 0;
    this.proxRoca = 8; this.proxPena = 2.5;
    this.rayoT = 0; this.rayoPoder = 0; this.inv = 0; this.flash = 0; this.saltoT = 0;
  }

  get ax() { return Math.min(0.5, this.ancho * 0.27); }

  texto(s, x, y, tam = 0.07, color = '#fff', dur = 1.6) { this.textos.push({ s, x, y, tam, color, t: 0, dur }); }

  romper(x, y, R) {
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * (0.05 + Math.random() * 0.9), v = 0.5 + Math.random() * 1.0;
      this.partes.push({ x, y, vx: Math.cos(a) * v + 0.15, vy: Math.sin(a) * v, r: R * (0.15 + Math.random() * 0.18), giro: 0, vg: (Math.random() - 0.5) * 10, t: 0, forma: D.formaPiedra(i + 3, 6) });
    }
    this.partes.push({ polvo: true, x, y, t: 0, R });
  }

  paso(dt, t, g) {
    this.g = g;
    this.textos = this.textos.filter(x => (x.t += dt) < x.dur);
    this.partes = this.partes.filter(p => {
      p.t += dt;
      if (!p.polvo) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.2 * dt; p.giro += p.vg * dt; }
      return p.t < 1.4;
    });
    this.flash = Math.max(0, this.flash - dt * 2);
    this.inv = Math.max(0, this.inv - dt);
    this.rayoT = Math.max(0, this.rayoT - dt);

    if (g.salto) { this.saltoT = 0.7; sfx.salto(); }
    this.saltoT = Math.max(0, this.saltoT - dt);
    this.impulso = this.saltoT > 0 ? Math.sin(Math.PI * (1 - this.saltoT / 0.7)) : 0;

    if (g.disparo) {
      this.rayoT = 0.7; this.rayoPoder = g.disparo.poder; sfx.rayo(g.disparo.poder);
      for (const c of this.cosas) {
        if (c.x < this.ax || c.muerta) continue;
        if (c.tipo === 'roca') { c.muerta = true; this.romper(c.x, SUELO - c.r, c.r); this.sumar(50, c.x); }
        else if (g.disparo.poder >= 0.35) {
          c.muerta = true; this.romper(c.x, SUELO - c.r, c.r); sfx.rompe();
          this.sumar(Math.round(150 + 350 * g.disparo.poder), c.x);
          this.texto('¡HECHA POLVO!', this.ancho / 2, 0.32, 0.07, '#fff');
        } else { c.x += 0.25; this.texto('¡Más carga!', c.x, 0.45, 0.05, '#FFE066'); }
      }
    }

    if (this.estado === 'espejo' || this.estado === 'fin') {
      if (g.manosArribaT > 1.2) { this.estado = 'cuenta'; this.cuentaT = 3; this.reiniciar(); this.ultimaCuenta = 4; }
    } else if (this.estado === 'cuenta') {
      this.cuentaT -= dt;
      const n = Math.ceil(this.cuentaT);
      if (n !== this.ultimaCuenta) { this.ultimaCuenta = n; sfx.cuenta(n > 0 ? 660 : 990); }
      if (this.cuentaT <= 0) { this.estado = 'juego'; this.repes0 = g.repes || 0; }
    } else if (this.estado === 'juego') {
      this.tj += dt;
      this.jugar(dt, g);
    }
  }

  sumar(n, x) {
    if (this.estado !== 'juego') return;
    this.puntos += n; sfx.punto();
    this.texto(`+${n}`, x, 0.5, 0.06, '#FFE066', 1.2);
  }

  jugar(dt, g) {
    const d = Math.min(1, this.tj / 90);
    const hayPena = this.cosas.some(c => c.tipo === 'pena' && !c.muerta);
    this.proxRoca -= dt; this.proxPena -= dt;
    if (this.proxPena <= 0 && !hayPena) {
      this.cosas.push({ tipo: 'pena', x: this.ancho + 0.15, r: 0.12, vel: 0.06 + 0.04 * d, forma: D.formaPiedra(7 + Math.floor(this.tj)), giro: 0 });
      this.proxPena = 12 - 4 * d + Math.random() * 3;
    }
    if (this.proxRoca <= 0 && !hayPena) {
      this.cosas.push({ tipo: 'roca', x: this.ancho + 0.08, r: 0.055, vel: 0.45 + 0.25 * d, forma: D.formaPiedra(Math.floor(this.tj * 7)), giro: 0 });
      this.proxRoca = 2.6 - 1.1 * d + Math.random() * 1.2;
    }
    if (g.repe) this.sumar(10, this.ax);

    const enAire = this.impulso > 0.3 || g.enAire;
    for (const c of this.cosas) {
      if (c.muerta) continue;
      c.x -= c.vel * dt;
      c.giro -= c.vel * dt / c.r;
      if (c.tipo === 'roca') {
        if (!c.paso && Math.abs(c.x - this.ax) < c.r + 0.05 && !enAire && this.inv <= 0) { c.paso = true; this.pegar(); }
        if (!c.paso && c.x < this.ax - 0.08) { c.paso = true; this.sumar(100, this.ax); this.texto('¡ESQUIVADA!', this.ancho / 2, 0.32, 0.06); }
        if (c.x < -0.2) c.muerta = true;
      } else if (c.x - c.r < this.ax + 0.09) {
        c.muerta = true; this.romper(c.x, SUELO - c.r, c.r);
        if (this.inv <= 0) this.pegar(); else sfx.rompe();
      }
    }
    this.cosas = this.cosas.filter(c => !c.muerta);
    if (this.vidas <= 0) { this.estado = 'fin'; sfx.fin(); }
  }

  pegar() {
    this.vidas--; this.inv = 1.5; this.flash = 0.7; sfx.golpe();
    this.texto('¡AUCH!', this.ax, 0.3, 0.07, '#FF4D6A');
  }

  // ---------- dibujo ----------
  dibujar(ctx, R, t) {
    const s = R.h;
    this.ancho = R.w / R.h;
    const X = v => R.x + v * s, Y = v => R.y + v * s, S = v => v * s;
    ctx.save();
    ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
    if (this.flash > 0) ctx.translate((Math.random() - 0.5) * S(0.02) * this.flash, (Math.random() - 0.5) * S(0.02) * this.flash);

    // cielo, sol, montañas, piso
    let gr = ctx.createLinearGradient(0, Y(0), 0, Y(SUELO));
    gr.addColorStop(0, '#231650'); gr.addColorStop(0.6, '#7A2E6E'); gr.addColorStop(1, '#F07A4A');
    ctx.fillStyle = gr; ctx.fillRect(R.x - 20, R.y - 20, R.w + 40, R.h + 40);
    const sx = X(this.ancho * 0.72), sy = Y(SUELO - 0.12);
    gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S(0.25));
    gr.addColorStop(0, 'rgba(255,217,128,.9)'); gr.addColorStop(0.35, 'rgba(255,180,100,.5)'); gr.addColorStop(1, 'rgba(255,150,100,0)');
    ctx.fillStyle = gr; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.beginPath(); ctx.moveTo(R.x, Y(SUELO));
    const pic = [];
    for (const [mx, h] of MONTANAS) { const px = R.x + mx * R.w, py = Y(SUELO - h * 0.36); ctx.lineTo(px, py); pic.push([px, py, h]); }
    ctx.lineTo(R.x + R.w, Y(SUELO)); ctx.closePath(); ctx.fillStyle = '#3B1F55'; ctx.fill();
    ctx.fillStyle = 'rgba(237,230,255,.85)';
    for (let i = 1; i < pic.length - 1; i++) {
      const [px, py, h] = pic[i];
      if (h > 0.75 && pic[i - 1][1] > py && pic[i + 1][1] > py) {
        const k = 0.18, ax_ = px + (pic[i - 1][0] - px) * k, ay = py + (pic[i - 1][1] - py) * k, bx = px + (pic[i + 1][0] - px) * k, by = py + (pic[i + 1][1] - py) * k;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ax_, ay); ctx.lineTo((ax_ + bx) / 2, Math.max(ay, by) - 4); ctx.lineTo(bx, by); ctx.fill();
      }
    }
    ctx.fillStyle = '#2A1B3D'; ctx.fillRect(R.x, Y(SUELO), R.w, R.h);
    ctx.fillStyle = 'rgba(255,176,112,.7)'; ctx.fillRect(R.x, Y(SUELO), R.w, S(0.006));
    ctx.fillStyle = '#4A3466';
    const corre = this.estado === 'juego' ? this.tj * 0.25 : 0;
    for (let i = 0; i < 20; i++) {
      const gx = ((i * 0.12 - corre) % (this.ancho + 0.12) + this.ancho + 0.12) % (this.ancho + 0.12) - 0.06;
      ctx.fillRect(X(gx), Y(SUELO + 0.04), S(0.05), S(0.007));
    }

    // piedras
    for (const c of this.cosas) D.piedra(ctx, X(c.x), Y(SUELO - c.r + 0.005), S(c.r), c.forma, c.giro);

    // muñeco
    const g = this.g || {};
    const J = this.puntosMuneco(R);
    let manos = null;
    if (J) {
      ctx.save(); ctx.translate(X(this.ax), Y(SUELO + 0.008)); ctx.scale(1, 0.18);
      ctx.beginPath(); ctx.arc(0, 0, S(0.12) * (1 - this.impulso * 0.5), 0, 7); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
      const parpadea = this.inv > 0 && Math.floor(t * 12) % 2 === 0;
      D.muneco(ctx, J, S(U), this.j.color, parpadea ? 0.35 : 1);
      if (J[15].v > 0.3 && J[16].v > 0.3) manos = { x: (J[15].x + J[16].x) / 2, y: (J[15].y + J[16].y) / 2 };
    } else {
      this.fantasma(ctx, X(this.ax), Y(SUELO), S(U), t);
    }

    // energía
    if (manos && g.carga > 0.04) D.bolaEnergia(ctx, manos.x, manos.y, S(0.02 + 0.07 * g.carga), t);
    if (this.rayoT > 0 && manos) {
      const w = S(0.025 + 0.06 * this.rayoPoder) * Math.min(1, this.rayoT / 0.25);
      D.rayo(ctx, manos.x, manos.y, R.x + R.w + 40, manos.y, w, t);
      D.bolaEnergia(ctx, manos.x, manos.y, w * 0.9, t);
    }

    // pedazos
    for (const p of this.partes) {
      const a = Math.max(0, 1 - p.t / 1.4);
      if (p.polvo) {
        for (let i = 0; i < 8; i++) {
          const an = i / 8 * Math.PI * 2, dd = S(0.06 + p.t * 0.25);
          ctx.beginPath(); ctx.arc(X(p.x) + Math.cos(an) * dd, Y(p.y) + Math.sin(an) * dd * 0.6, S(0.03 + p.t * 0.06), 0, 7);
          ctx.fillStyle = `rgba(220,205,230,${0.25 * a})`; ctx.fill();
        }
      } else D.piedra(ctx, X(p.x), Y(p.y), S(p.r), p.forma, p.giro, a);
    }

    if (this.flash > 0) { ctx.fillStyle = `rgba(255,60,90,${this.flash * 0.35})`; ctx.fillRect(R.x, R.y, R.w, R.h); }

    this.hud(ctx, R, X, Y, S, g, t, !!J);
    ctx.restore();
  }

  puntosMuneco(R) {
    const L = this.j.L, g = this.g;
    if (!L || !g || !g.ok || !g.base) return null;
    const s = R.h, a = this.j.aspecto, b = g.base;
    const esc = U / b.torso;
    const cadMx = (1 - (L[23].x + L[24].x) / 2) * a;
    const piernas = b.tobY != null ? (b.tobY - b.caderaY) * esc : 1.75 * U;
    const cadY0 = SUELO - Math.min(2.2 * U, Math.max(1.4 * U, piernas)) - 0.02;
    const lift = this.impulso * 0.22;
    return L.map(p => ({
      x: R.x + (this.ax + ((1 - p.x) * a - cadMx) * esc) * s,
      y: R.y + (cadY0 + (p.y - b.caderaY) * esc - lift) * s,
      v: p.v
    }));
  }

  fantasma(ctx, x, suelo, u, t) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(x, suelo - 3.2 * u, 0.33 * u, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 0.6 * u, suelo - 2.8 * u, 1.2 * u, 1.15 * u, 0.2 * u) : ctx.rect(x - 0.6 * u, suelo - 2.8 * u, 1.2 * u, 1.15 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 0.3 * u, suelo - 1.65 * u); ctx.lineTo(x - 0.35 * u, suelo); ctx.moveTo(x + 0.3 * u, suelo - 1.65 * u); ctx.lineTo(x + 0.35 * u, suelo); ctx.stroke();
    ctx.restore();
  }

  hud(ctx, R, X, Y, S, g, t, hayCuerpo) {
    const txt = (s, x, y, tam, color = '#fff', al = 'center', peso = 800) => {
      let px = Math.round(S(tam));
      ctx.font = `${peso} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
      const ancho = ctx.measureText(s).width, max = R.w * 0.92;
      if (ancho > max) { px = Math.floor(px * max / ancho); ctx.font = `${peso} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; }
      ctx.textAlign = al; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(s, x + S(0.004), y + S(0.005));
      ctx.fillStyle = color; ctx.fillText(s, x, y);
    };
    const W = this.ancho;
    txt(this.j.nombre, X(0.03), Y(0.05), 0.035, this.j.color, 'left');
    if (this.estado === 'juego' || this.estado === 'fin') {
      for (let i = 0; i < 3; i++) D.corazon(ctx, X(0.05 + i * 0.06), Y(0.085), S(0.045), i < this.vidas);
      txt('NIVEL DE PELEA', X(W - 0.03), Y(0.045), 0.025, '#A9B1D6', 'right', 700);
      txt(this.puntos.toLocaleString('es-AR'), X(W - 0.03), Y(0.09), 0.055, '#fff', 'right');
    }
    // barra de poder
    const angosto = W < 1.2;
    const bw = angosto ? W * 0.6 : Math.min(0.7, W * 0.4), bx = angosto ? W * 0.32 : W / 2 - bw / 2, by = angosto ? 0.14 : 0.035;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(X(bx), Y(by), S(bw), S(0.028));
    if (g.carga > 0.01) {
      const gr = ctx.createLinearGradient(X(bx), 0, X(bx + bw), 0); gr.addColorStop(0, '#3DF5FF'); gr.addColorStop(1, '#fff');
      ctx.fillStyle = gr; ctx.fillRect(X(bx), Y(by), S(bw * g.carga), S(0.028));
    }
    txt('PODER', X(bx - 0.015), Y(by + 0.014), 0.025, '#fff', 'right', 700);

    const centro = W < 1.2 ? X(W / 2) : X((this.ax + 0.25 + W) / 2);
    if (!hayCuerpo) {
      txt('Buscando tu cuerpo…', centro, Y(0.3), 0.055);
      txt('Parate enfrente del celu, a 2 o 3 metros', centro, Y(0.37), 0.035, '#E6E0FF', 'center', 600);
    } else if (this.estado === 'espejo' || this.estado === 'fin') {
      if (this.estado === 'fin') {
        txt('¡SE TERMINÓ!', centro, Y(0.22), 0.08, '#FFE066');
        txt(`Nivel de pelea: ${this.puntos.toLocaleString('es-AR')}`, centro, Y(0.3), 0.045);
      }
      const y0 = this.estado === 'fin' ? 0.38 : 0.24;
      txt(this.estado === 'fin' ? 'Manos arriba para la revancha' : 'Levantá las dos manos para empezar', centro, Y(y0), 0.045);
      const k = Math.min(1, g.manosArribaT / 1.2);
      if (k > 0) {
        ctx.beginPath(); ctx.arc(centro, Y(y0 + 0.08), S(0.03), -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
        ctx.lineWidth = S(0.01); ctx.strokeStyle = '#3DF5FF'; ctx.stroke();
      }
      if (this.estado === 'espejo') {
        const ay = [['Sentadilla + manos juntas', 'cargás energía'], ['Te parás y empujás', 'sale la onda'], ['Saltás', 'esquivás rocas']];
        ay.forEach(([a, b], i) => {
          txt(a, centro, Y(0.4 + i * 0.09), 0.038, '#fff', 'center', 800);
          txt(b, centro, Y(0.44 + i * 0.09), 0.03, '#E6E0FF', 'center', 500);
        });
      }
    } else if (this.estado === 'cuenta') {
      const n = Math.ceil(this.cuentaT);
      txt(n > 0 ? String(n) : '¡YA!', centro, Y(0.35), 0.18, '#FFE066');
    } else if (this.estado === 'juego') {
      const pena = this.cosas.find(c => c.tipo === 'pena');
      const roca = this.cosas.find(c => c.tipo === 'roca' && !c.paso && c.x > this.ax && c.x - this.ax < 0.55);
      if (roca) txt('¡SALTÁ!', centro, Y(0.25), 0.07, '#FFE066');
      else if (pena && g.carga < 0.2) txt('¡Cargá! Sentadilla con las manos juntas', centro, Y(0.25), 0.04);
      else if (pena) txt('¡Parate y empujá!', centro, Y(0.25), 0.055, '#3DF5FF');
    }
    for (const x of this.textos) {
      const k = x.t / x.dur;
      ctx.globalAlpha = 1 - Math.max(0, (k - 0.7) / 0.3);
      txt(x.s, X(x.x), Y(x.y - 0.05 * k), x.tam * (1 + 0.15 * Math.max(0, 1 - x.t * 6)), x.color);
      ctx.globalAlpha = 1;
    }
  }
}

// Reparte la pantalla entre 1 o 2 jugadores.
export function dibujarTodo(ctx, jugadores, W, H, t) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const n = jugadores.length;
  jugadores.forEach((j, i) => {
    const w = n === 1 ? W : (W - 8) / 2;
    j.mundo.dibujar(ctx, { x: i * (w + 8), y: 0, w, h: H }, t);
  });
}
