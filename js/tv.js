import { serTele } from './net.js';
import { desempaquetar } from './pose.js';
import { Jugador, dibujarTodo } from './juego.js';
import { activarSonido } from './sonido.js';

function qrSvg(texto) {
  const qr = qrcode(0, 'M'); qr.addData(texto); qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
}

export function start(app) {
  app.innerHTML = `
    <div class="tv">
      <canvas id="c"></canvas>
      <div class="espera" id="espera">
        <div class="qr" id="qr"></div>
        <div>
          <h1>KINECT<br><span>CASERO</span></h1>
          <ol>
            <li>Escaneá el QR con el celu</li>
            <li>Tocá <b>Activar cámara</b></li>
            <li>Apoyá el celu a 2 o 3 metros, mirándote</li>
          </ol>
          <div class="codigo" id="codigo">Preparando…</div>
        </div>
      </div>
      <div class="qrmini" id="qrmini" hidden></div>
      <div class="estado" id="estado"></div>
    </div>`;
  const c = document.getElementById('c'), ctx = c.getContext('2d');
  const espera = document.getElementById('espera'), qrmini = document.getElementById('qrmini'), estado = document.getElementById('estado');
  const jugadores = [];
  let codigo = null;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.min(1920, Math.round(innerWidth * dpr));
    c.height = Math.round(c.width * innerHeight / innerWidth);
  }
  medir(); addEventListener('resize', medir);
  addEventListener('pointerdown', activarSonido);
  addEventListener('keydown', activarSonido);

  function refrescar() {
    espera.hidden = jugadores.length > 0;
    qrmini.hidden = !(jugadores.length === 1 && codigo);
  }

  serTele({
    alListo(cod) {
      codigo = cod;
      const url = `${location.origin}${location.pathname}#cel?k=${cod}`;
      document.getElementById('qr').innerHTML = qrSvg(url);
      document.getElementById('codigo').innerHTML = `Código: <b>${cod}</b>`;
      qrmini.innerHTML = qrSvg(url) + '<small>Jugador 2</small>';
      refrescar();
    },
    alConectar(conn) {
      let j = null;
      conn.on('open', () => {
        if (jugadores.length >= 2) { conn.send({ t: 'lleno' }); setTimeout(() => conn.close(), 500); return; }
        const slot = jugadores.some(x => x.slot === 0) ? 1 : 0;
        j = new Jugador(slot);
        j.conn = conn;
        jugadores.push(j); jugadores.sort((a, b) => a.slot - b.slot);
        conn.send({ t: 'bienvenido', slot, color: j.color });
        refrescar();
      });
      conn.on('data', d => {
        if (!j || !d) return;
        if (d.t === 'p') j.recibir(desempaquetar(d.l), d.a);
      });
      conn.on('close', () => {
        const i = jugadores.indexOf(j);
        if (i >= 0) jugadores.splice(i, 1);
        refrescar();
      });
    },
    alError(e) { estado.textContent = 'Problema de conexión: ' + (e.type || e); }
  });

  let t0 = performance.now(), tAnt = t0;
  function cuadro(ahora) {
    const dt = Math.min(0.05, (ahora - tAnt) / 1000); tAnt = ahora;
    const t = (ahora - t0) / 1000;
    for (const j of jugadores) j.paso(dt, t);
    if (jugadores.length) dibujarTodo(ctx, jugadores, c.width, c.height, t);
    estado.textContent = jugadores.map(j => `${j.nombre.toLowerCase()}: ${j.porSeg} datos/s`).join(' · ');
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
}
