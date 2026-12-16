// Dibujos compartidos: muñeco, esqueleto, piedras, energía.

export const COLORES = ['#FF8A3D', '#C77DFF'];
export const CIAN = '#3DF5FF';

export const HUESOS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32],
  [15, 17], [15, 19], [15, 21], [17, 19], [16, 18], [16, 20], [16, 22], [18, 20],
  [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10]];

export function oscurecer(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

// Esqueleto sobre la imagen de la cámara. J: puntos en pantalla [{x,y,v}]
export function esqueleto(ctx, J, escala = 1, color = CIAN) {
  ctx.lineCap = 'round';
  for (const [a, b] of HUESOS) {
    if (J[a].v < 0.4 || J[b].v < 0.4) continue;
    ctx.beginPath(); ctx.moveTo(J[a].x, J[a].y); ctx.lineTo(J[b].x, J[b].y);
    ctx.strokeStyle = color; ctx.globalAlpha = 0.35; ctx.lineWidth = 9 * escala; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 3.5 * escala; ctx.stroke();
  }
  for (const p of J) {
    if (p.v < 0.4) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, 9 * escala, 0, 7); ctx.fillStyle = color; ctx.globalAlpha = 0.3; ctx.fill();
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 * escala, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  }
}

function linea(ctx, pts, ancho, color) {
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.lineWidth = ancho; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
const visible = (...ps) => ps.every(p => p.v >= 0.3);

// Muñeco de frente, como en el video. u = largo del torso en píxeles.
export function muneco(ctx, J, u, color, alfa = 1) {
  ctx.save(); ctx.globalAlpha = alfa;
  const os = oscurecer(color, 0.8);
  const [hi, hd, ci, cd] = [J[11], J[12], J[23], J[24]];
  // piernas
  for (const [c, r, t] of [[23, 25, 27], [24, 26, 28]]) {
    if (visible(J[c], J[r], J[t])) linea(ctx, [J[c], J[r], J[t]], 0.3 * u, os);
    else if (visible(J[c], J[r])) linea(ctx, [J[c], J[r]], 0.3 * u, os);
  }
  // torso
  ctx.beginPath(); ctx.moveTo(hi.x, hi.y); ctx.lineTo(hd.x, hd.y); ctx.lineTo(cd.x, cd.y); ctx.lineTo(ci.x, ci.y); ctx.closePath();
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 0.26 * u; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
  // cuello y cabeza
  const hom = { x: (hi.x + hd.x) / 2, y: (hi.y + hd.y) / 2 };
  let cab = J[0];
  if (visible(J[7], J[8])) cab = { x: (J[7].x + J[8].x) / 2, y: (J[7].y + J[8].y) / 2 - 0.05 * u };
  const rc = 0.33 * u;
  linea(ctx, [hom, { x: cab.x, y: cab.y + rc * 0.6 }], 0.2 * u, color);
  // brazos
  for (const [h, c, m] of [[11, 13, 15], [12, 14, 16]]) {
    if (visible(J[h], J[c], J[m])) linea(ctx, [J[h], J[c], J[m]], 0.25 * u, color);
    else if (visible(J[h], J[c])) linea(ctx, [J[h], J[c]], 0.25 * u, color);
  }
  ctx.beginPath(); ctx.arc(cab.x, cab.y, rc, 0, 7); ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.arc(cab.x, cab.y, rc, Math.PI * 1.08, Math.PI * 1.92); ctx.lineWidth = 0.09 * u; ctx.strokeStyle = '#fff'; ctx.stroke();
  for (const m of [15, 16]) {
    if (J[m].v < 0.3) continue;
    ctx.beginPath(); ctx.arc(J[m].x, J[m].y, 0.15 * u, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.restore();
}

export function formaPiedra(semilla, n = 10) {
  let s = semilla * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const f = [];
  for (let i = 0; i < n; i++) f.push([i / n * Math.PI * 2, 0.78 + rnd() * 0.27]);
  return f;
}

export function piedra(ctx, x, y, R, forma, giro = 0, alfa = 1) {
  ctx.save(); ctx.globalAlpha = alfa;
  ctx.beginPath();
  forma.forEach(([a, k], i) => {
    const px = x + Math.cos(a + giro) * R * k, py = y + Math.sin(a + giro) * R * k;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  });
  ctx.closePath();
  const g = ctx.createLinearGradient(x - R, y - R, x + R, y + R);
  g.addColorStop(0, '#B3A8BD'); g.addColorStop(1, '#544A66');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = R * 0.07; ctx.strokeStyle = '#261F33'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - R * 0.2, y - R * 0.4); ctx.lineTo(x, y - R * 0.1); ctx.lineTo(x - R * 0.1, y + R * 0.25);
  ctx.lineWidth = R * 0.05; ctx.globalAlpha = alfa * 0.6; ctx.stroke();
  ctx.restore();
}

export function bolaEnergia(ctx, x, y, R, t) {
  let g = ctx.createRadialGradient(x, y, 0, x, y, R * 3.2);
  g.addColorStop(0, 'rgba(61,245,255,.55)'); g.addColorStop(1, 'rgba(61,245,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 3.2, 0, 7); ctx.fill();
  g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, '#fff'); g.addColorStop(0.45, 'rgba(190,255,255,.95)'); g.addColorStop(1, 'rgba(61,245,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(210,255,255,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const n = 4 + Math.floor(R / 8);
  for (let i = 0; i < n; i++) {
    const a = (Math.sin(t * 13 + i * 7.1) * 0.5 + 0.5) * Math.PI * 2 + i;
    const d0 = R * (0.95 + 0.3 * Math.abs(Math.sin(t * 9 + i))), d1 = d0 + R * 0.5;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); ctx.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1); ctx.stroke();
  }
}

export function rayo(ctx, x0, y0, x1, y1, w, t) {
  w *= 1 + 0.08 * Math.sin(t * 40);
  ctx.lineCap = 'round';
  for (const [k, c] of [[3.2, 'rgba(61,245,255,.18)'], [1.8, 'rgba(61,245,255,.35)'], [1, 'rgba(61,245,255,.95)'], [0.45, '#fff']]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w * k; ctx.strokeStyle = c; ctx.stroke();
  }
}

export function corazon(ctx, x, y, s, lleno) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.fillStyle = lleno ? '#FF4D6A' : 'rgba(255,255,255,.18)'; ctx.fill();
}
