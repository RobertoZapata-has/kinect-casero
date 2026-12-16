// Todo en un solo aparato: la cámara y el juego en la misma pantalla. Sirve para probar sin tele.
import { abrirCamara, crearDetector, seguir, mantenerPantalla } from './pose.js';
import { Jugador, dibujarTodo } from './juego.js';
import { esqueleto } from './dibujo.js';
import { activarSonido } from './sonido.js';
import { botonInstalar } from './instalar.js';

export function start(app) {
  app.innerHTML = `
    <div class="solo">
      <canvas class="juego" id="c"></canvas>
      <div class="pip" id="pip" hidden><video id="v" playsinline muted></video><canvas id="o"></canvas></div>
      <div class="inicio" id="inicio">
        <div class="logo">KINECT<span>CASERO</span></div>
        <p>Modo prueba: la cámara y el juego en este mismo aparato. Apoyalo a 2 o 3 metros, mirándote, y que se te vea el cuerpo entero.</p>
        <button class="btn" id="go">Activar cámara</button>
        <p class="cargando" id="carg"></p>
        <div id="inst"></div>
      </div>
    </div>`;
  const $ = id => document.getElementById(id);
  const c = $('c'), ctx = c.getContext('2d'), v = $('v'), o = $('o'), octx = o.getContext('2d');
  const j = new Jugador(0);
  botonInstalar($('inst'));

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr);
  }
  medir(); addEventListener('resize', medir);

  $('go').onclick = async () => {
    activarSonido();
    $('go').disabled = true;
    try {
      $('carg').textContent = 'Abriendo la cámara…';
      await abrirCamara(v);
      $('carg').textContent = 'Cargando el detector de cuerpo… (la primera vez tarda un poco)';
      const det = await crearDetector();
      $('inicio').hidden = true; $('pip').hidden = false;
      mantenerPantalla();
      seguir(v, det, (L, aspecto) => {
        j.recibir(L, aspecto);
        if (o.width !== v.videoWidth) { o.width = v.videoWidth; o.height = v.videoHeight; }
        octx.clearRect(0, 0, o.width, o.height);
        if (L) esqueleto(octx, L.map(p => ({ x: p.x * o.width, y: p.y * o.height, v: p.v })), o.width / 480);
      });
      let tAnt = performance.now(); const t0 = tAnt;
      const cuadro = (ahora) => {
        const dt = Math.min(0.05, (ahora - tAnt) / 1000); tAnt = ahora;
        j.paso(dt, (ahora - t0) / 1000);
        dibujarTodo(ctx, [j], c.width, c.height, (ahora - t0) / 1000);
        requestAnimationFrame(cuadro);
      };
      requestAnimationFrame(cuadro);
    } catch (e) {
      console.error(e);
      $('go').disabled = false;
      $('carg').textContent = e.name === 'NotAllowedError' ? 'Necesito permiso para usar la cámara.' : 'No pude arrancar: ' + (e.message || e);
    }
  };
}
