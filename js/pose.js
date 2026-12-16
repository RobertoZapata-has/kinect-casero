// Cámara + detección de cuerpo (MediaPipe Pose Landmarker), todo dentro del aparato.
import { FilesetResolver, PoseLandmarker } from '../vendor/tasks-vision/vision_bundle.mjs';

const base = new URL('..', import.meta.url).href.replace(/\/$/, '');

export async function abrirCamara(video) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
    audio: false
  });
  video.srcObject = stream;
  video.muted = true;
  video.setAttribute('playsinline', '');
  await video.play();
  return stream;
}

export async function crearDetector() {
  const fs = await FilesetResolver.forVisionTasks(`${base}/vendor/tasks-vision/wasm`);
  const opciones = (delegate) => ({
    baseOptions: { modelAssetPath: `${base}/models/pose_landmarker_lite.task`, delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  try {
    return await PoseLandmarker.createFromOptions(fs, opciones('GPU'));
  } catch (e) {
    console.warn('GPU no disponible, uso CPU', e);
    return await PoseLandmarker.createFromOptions(fs, opciones('CPU'));
  }
}

// Llama a alListo(puntos|null, aspecto) cada vez que hay un cuadro nuevo de la cámara.
export function seguir(video, detector, alListo) {
  let ultimo = -1, vivo = true;
  function paso() {
    if (!vivo) return;
    if (video.readyState >= 2 && video.currentTime !== ultimo) {
      ultimo = video.currentTime;
      const r = detector.detectForVideo(video, performance.now());
      const lm = r.landmarks && r.landmarks[0];
      const aspecto = (video.videoWidth || 4) / (video.videoHeight || 3);
      alListo(lm ? lm.map(p => ({ x: p.x, y: p.y, v: p.visibility ?? 1 })) : null, aspecto);
    }
    requestAnimationFrame(paso);
  }
  paso();
  return () => { vivo = false; };
}

// Para mandar por la red: 33 puntos * (x, y, visibilidad) en enteros.
export function empaquetar(L) {
  if (!L) return null;
  const out = new Array(L.length * 3);
  for (let i = 0; i < L.length; i++) {
    out[i * 3] = Math.round(L[i].x * 1000);
    out[i * 3 + 1] = Math.round(L[i].y * 1000);
    out[i * 3 + 2] = Math.round((L[i].v ?? 1) * 100);
  }
  return out;
}
export function desempaquetar(a) {
  if (!a) return null;
  const L = [];
  for (let i = 0; i < a.length; i += 3) L.push({ x: a[i] / 1000, y: a[i + 1] / 1000, v: a[i + 2] / 100 });
  return L;
}

export async function mantenerPantalla() {
  try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) {}
}
