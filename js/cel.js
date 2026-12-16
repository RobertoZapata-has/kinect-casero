import { unirse } from './net.js';
import { abrirCamara, crearDetector, seguir, empaquetar, mantenerPantalla } from './pose.js';
import { esqueleto } from './dibujo.js';
import { botonInstalar } from './instalar.js';

export function start(app) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const codigo = (q.get('k') || '').toUpperCase();
  app.innerHTML = `
    <div class="cel">
      <video id="v" playsinline muted></video>
      <canvas class="over" id="o"></canvas>
      <div class="top"><div class="pill"><span class="dot wait" id="dot"></span><span id="est">Conectando con la tele ${codigo}…</span></div></div>
      <div class="tip" id="tip" hidden></div>
      <div class="inicio" id="inicio">
        <h2>Kinect casero</h2>
        <p>El celu te mira con la cámara de adelante y manda tus movimientos a la tele. La imagen no sale del celu: solo viajan los puntos del cuerpo.</p>
        <button class="btn" id="go">Activar cámara</button>
        <p class="cargando" id="carg"></p>
        <div id="inst"></div>
      </div>
    </div>`;
  const $ = id => document.getElementById(id);
  const v = $('v'), o = $('o'), octx = o.getContext('2d');
  botonInstalar($('inst'));
  let color = '#3DF5FF', conectado = false, bienvenido = false;

  const red = unirse(codigo, {
    alAbrir() { conectado = true; $('dot').className = 'dot ok'; if (!bienvenido) $('est').textContent = 'Conectado a la tele'; },
    alDatos(d) {
      if (d.t === 'bienvenido') { bienvenido = true; color = d.color; $('est').innerHTML = `Conectado · <b style="color:${d.color}">Jugador ${d.slot + 1}</b>`; }
      if (d.t === 'lleno') { $('dot').className = 'dot err'; $('est').textContent = 'Ya hay 2 jugadores'; }
    },
    alCerrar() { conectado = false; $('dot').className = 'dot err'; $('est').textContent = 'Se cortó con la tele'; },
    alError(e) {
      $('dot').className = 'dot err';
      $('est').textContent = e.type === 'peer-unavailable' ? `No encuentro la tele ${codigo}` : 'Problema de conexión';
    }
  });

  $('go').onclick = async () => {
    $('go').disabled = true;
    try {
      $('carg').textContent = 'Abriendo la cámara…';
      await abrirCamara(v);
      $('carg').textContent = 'Cargando el detector de cuerpo… (la primera vez tarda un poco)';
      const det = await crearDetector();
      $('inicio').hidden = true; $('tip').hidden = false;
      mantenerPantalla();
      let ultimoEnvio = 0;
      seguir(v, det, (L, aspecto) => {
        if (o.width !== v.videoWidth) { o.width = v.videoWidth; o.height = v.videoHeight; }
        octx.clearRect(0, 0, o.width, o.height);
        if (L) esqueleto(octx, L.map(p => ({ x: p.x * o.width, y: p.y * o.height, v: p.v })), o.width / 480, color);
        const tip = $('tip');
        if (!L) tip.textContent = 'No te veo: ponete enfrente del celu';
        else if (Math.min(L[27].v, L[28].v) < 0.5) tip.textContent = 'Alejate un poco: no se te ven los pies';
        else tip.textContent = conectado ? '¡Perfecto! Ahora mirá la tele' : 'Te veo entero. Falta conectar con la tele';
        const ahora = performance.now();
        if (ahora - ultimoEnvio > 30) { ultimoEnvio = ahora; red.enviar({ t: 'p', a: +aspecto.toFixed(3), l: empaquetar(L) }); }
      });
    } catch (e) {
      console.error(e);
      $('go').disabled = false;
      $('carg').textContent = e.name === 'NotAllowedError' ? 'Necesito permiso para usar la cámara.' : 'No pude arrancar la cámara: ' + (e.message || e);
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mantenerPantalla(); });
}
