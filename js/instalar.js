// Botón "Instalar en el celu": en Android usa el aviso del navegador; en iPhone explica cómo hacerlo.
let aviso = null;
const escuchas = new Set();

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  aviso = e;
  escuchas.forEach(f => f());
});
addEventListener('appinstalled', () => { aviso = null; escuchas.forEach(f => f()); });

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function botonInstalar(donde) {
  if (instalada()) return;
  const b = document.createElement('button');
  b.className = 'btn sec instalar';
  b.innerHTML = '<span aria-hidden="true">⬇</span> Instalar en el celu';
  const nota = document.createElement('p');
  nota.className = 'nota-instalar';
  nota.hidden = true;
  donde.append(b, nota);

  function refrescar() {
    if (instalada()) { b.remove(); nota.remove(); return; }
    b.hidden = !(aviso || esIOS());
  }
  escuchas.add(refrescar);
  refrescar();

  b.onclick = async () => {
    if (aviso) {
      aviso.prompt();
      const r = await aviso.userChoice.catch(() => null);
      if (r && r.outcome === 'accepted') { aviso = null; b.remove(); nota.remove(); }
    } else if (esIOS()) {
      nota.hidden = false;
      nota.innerHTML = 'En iPhone: tocá <b>Compartir</b> (el cuadrado con la flecha) y después <b>Agregar a inicio</b>.';
    } else {
      nota.hidden = false;
      nota.innerHTML = 'Abrí el menú del navegador (⋮) y tocá <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.';
    }
  };
  // si el navegador todavía no avisó, igual mostramos el botón con la explicación
  setTimeout(() => { if (!instalada() && b.isConnected) b.hidden = false; }, 2500);
}
