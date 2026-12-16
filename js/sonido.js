// Efectos de sonido sintetizados (sin archivos).
let ac = null;
export function activarSonido() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) {}
}
function tono(f0, f1, dur, tipo = 'sine', vol = 0.2, demora = 0) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + demora;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
function ruido(dur, vol = 0.3, corte = 800) {
  if (!ac || ac.state !== 'running') return;
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = corte; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}
export const sfx = {
  salto: () => tono(300, 700, 0.25, 'square', 0.08),
  golpe: () => { tono(160, 50, 0.4, 'sawtooth', 0.2); ruido(0.3, 0.3, 500); },
  rayo: (p) => { tono(200, 900, 0.5, 'sawtooth', 0.12 + 0.1 * p); ruido(0.7, 0.25, 2500); },
  rompe: () => { tono(120, 40, 0.6, 'sine', 0.4); ruido(0.6, 0.45, 900); },
  punto: () => { tono(880, 880, 0.12, 'sine', 0.12); tono(1320, 1320, 0.15, 'sine', 0.12, 0.08); },
  cuenta: (f = 660) => tono(f, f, 0.18, 'square', 0.08),
  fin: () => { tono(523, 523, 0.2, 'triangle', 0.15); tono(392, 392, 0.2, 'triangle', 0.15, 0.2); tono(262, 262, 0.4, 'triangle', 0.15, 0.4); }
};
