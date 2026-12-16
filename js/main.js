import { botonInstalar } from './instalar.js';

const app = document.getElementById('app');
const h = location.hash;

addEventListener('hashchange', () => location.reload());

if (h.startsWith('#tv')) {
  import('./tv.js').then(m => m.start(app));
} else if (h.startsWith('#cel')) {
  import('./cel.js').then(m => m.start(app));
} else if (h.startsWith('#solo')) {
  import('./solo.js').then(m => m.start(app));
} else {
  app.innerHTML = `
    <div class="portada">
      <div class="logo">KINECT<span>CASERO</span></div>
      <p>Tu cuerpo es el joystick. El celu te mira con la cámara y la tele muestra el juego.</p>
      <button class="btn" id="tv">Soy la tele</button>
      <button class="btn sec" id="solo">Probar todo en este aparato</button>
      <div id="inst"></div>
      <p style="font-size:15px">Para jugar con la tele: abrí esta página en la tele, tocá <b>Soy la tele</b> y escaneá el QR con el celu.</p>
    </div>`;
  document.getElementById('tv').onclick = () => { location.hash = '#tv'; };
  document.getElementById('solo').onclick = () => { location.hash = '#solo'; };
  botonInstalar(document.getElementById('inst'));
}
