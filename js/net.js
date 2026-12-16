// Conexión tele <-> celu con PeerJS (igual que el Dojo): la tele tiene un código de 4 letras.
const PREFIJO = 'kinect-casero-v1-';
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

function codigoNuevo() {
  let c = '';
  for (let i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)];
  return c;
}

export function serTele({ alListo, alConectar, alError }) {
  let peer;
  function abrir() {
    const codigo = codigoNuevo();
    peer = new Peer(PREFIJO + codigo, { debug: 0 });
    peer.on('open', () => alListo(codigo));
    peer.on('connection', c => alConectar(c));
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { peer.destroy(); abrir(); }
      else alError && alError(e);
    });
  }
  abrir();
  return () => peer;
}

export function unirse(codigo, { alAbrir, alDatos, alCerrar, alError }) {
  const peer = new Peer({ debug: 0 });
  let conn = null;
  peer.on('open', () => {
    conn = peer.connect(PREFIJO + codigo.toUpperCase(), { serialization: 'json' });
    conn.on('open', () => alAbrir(conn));
    conn.on('data', d => alDatos && alDatos(d));
    conn.on('close', () => alCerrar && alCerrar());
    conn.on('error', e => alError && alError(e));
  });
  peer.on('error', e => alError && alError(e));
  return { enviar: d => { if (conn && conn.open) conn.send(d); }, peer };
}
