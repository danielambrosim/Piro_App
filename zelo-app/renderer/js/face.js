// Detecção de rosto local com MediaPipe Face Landmarker (arquivos em ../vendor, sem rede).
import { FilesetResolver, FaceLandmarker } from '../vendor/vision_bundle.mjs';

const WINDOW = 8;           // média móvel de ~8 frames
const LOST_AFTER_MS = 250;  // tolera falhas de 1–2 frames antes de dizer que perdeu

export const face = new EventTarget();

let landmarker = null;
let video = null;
let rafId = 0;
let lastVideoTime = -1;
let present = false;
let lastSeen = 0;
let history = [];
export let lastLandmarks = null;

export async function initFace() {
  if (landmarker) return;
  const fileset = await FilesetResolver.forVisionTasks(new URL('../vendor/wasm', import.meta.url).href);
  const opts = (delegate) => ({
    baseOptions: { modelAssetPath: new URL('../vendor/face_landmarker.task', import.meta.url).href, delegate },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
  });
  try {
    landmarker = await FaceLandmarker.createFromOptions(fileset, opts('GPU'));
  } catch (err) {
    console.warn('[face] GPU indisponível, usando CPU:', err.message);
    landmarker = await FaceLandmarker.createFromOptions(fileset, opts('CPU'));
  }
  console.log('[face] modelo carregado');
}

export function startFace(videoEl) {
  video = videoEl;
  stopFace();
  rafId = requestAnimationFrame(loop);
}

export function stopFace() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  lastVideoTime = -1;
  history = [];
  lastLandmarks = null;
  if (present) setPresent(false);
}

function loop() {
  rafId = requestAnimationFrame(loop);
  if (!landmarker || !video || video.readyState < 2 || video.currentTime === lastVideoTime) return;
  lastVideoTime = video.currentTime;

  let res;
  try {
    res = landmarker.detectForVideo(video, performance.now());
  } catch (err) {
    console.warn('[face] falha num frame:', err.message);
    return;
  }

  const now = performance.now();
  if (res.faceLandmarks?.length) {
    lastSeen = now;
    lastLandmarks = res.faceLandmarks[0];
    if (!present) setPresent(true);
    const cats = res.faceBlendshapes?.[0]?.categories;
    if (cats) emitExpression(cats);
  } else {
    lastLandmarks = null;
    if (present && now - lastSeen > LOST_AFTER_MS) setPresent(false);
  }
}

function setPresent(v) {
  present = v;
  if (!v) history = [];
  face.dispatchEvent(new Event(v ? 'faceFound' : 'faceLost'));
}

// Sinais de expressão. Servem só para o Zelo decidir se pergunta algo; nunca viram conclusão de saúde.
function emitExpression(cats) {
  const s = Object.fromEntries(cats.map((c) => [c.categoryName, c.score]));
  const avg = (a, b) => ((s[a] ?? 0) + (s[b] ?? 0)) / 2;
  history.push({
    smile: avg('mouthSmileLeft', 'mouthSmileRight'),
    browFrown: avg('browDownLeft', 'browDownRight'),
    mouthOpen: s.jawOpen ?? 0,
    eyesClosed: avg('eyeBlinkLeft', 'eyeBlinkRight'), // pálpebra caída / olhos fechando
    mouthDown: avg('mouthFrownLeft', 'mouthFrownRight'), // cantos da boca para baixo
    browInnerUp: s.browInnerUp ?? 0, // sobrancelha interna levantada
  });
  if (history.length > WINDOW) history.shift();
  face.dispatchEvent(new CustomEvent('blendshapes', { detail: average(history) }));
}

export function average(list) {
  const out = { smile: 0, browFrown: 0, mouthOpen: 0, eyesClosed: 0, mouthDown: 0, browInnerUp: 0 };
  for (const h of list) for (const k in out) out[k] += h[k] / list.length;
  return out;
}

export const isFacePresent = () => present;
