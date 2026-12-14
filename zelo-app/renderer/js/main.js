import { startCamera, stopCamera, isCameraOn, errorKind, CAMERA_ERRORS } from './camera.js';
import { face, initFace, startFace, stopFace, isFacePresent, lastLandmarks } from './face.js';
import { setMood, setSpeaking, getZeloState } from './zelo.js';
import { createDialog } from './dialog.js';
import * as speech from './speech.js';
import { publish } from './bridge.js';

const $ = (id) => document.getElementById(id);
const video = $('video');
const canvas = $('overlay');
const ctx = canvas.getContext('2d');
const cam = $('cam');

let expression = { smile: 0, browFrown: 0, mouthOpen: 0, eyesClosed: 0, mouthDown: 0, browInnerUp: 0 };
let sayToken = 0;

function setStatus(text, kind) {
  $('statusText').textContent = text;
  $('statusDot').dataset.kind = kind;
}

// ---------- Diálogo ----------
const dialog = createDialog({
  say(text, mood) {
    const token = ++sayToken;
    $('bubbleText').textContent = text;
    setMood(mood);
    speech.speak(text, {
      onStart: () => token === sayToken && setSpeaking(true),
      onEnd: () => token === sayToken && setSpeaking(false),
    });
  },
  // Se o foco sumiu (botão escondido), leva o teclado para o próximo controle útil.
  showPain: (on) => { $('painBox').hidden = !on; if (on && focusLost()) $('painBox').querySelector('button').focus(); },
  showRestart: (on) => { $('btnRestart').hidden = !on; if (on && focusLost()) $('btnRestart').focus(); },
  scan: (on) => (cam.dataset.scan = on ? 'on' : 'off'),
  onState: () => sendBridge(),
  showChoices(list) {
    const box = $('choiceBox');
    box.replaceChildren(...(list || []).map(({ id, label }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.dataset.choice = id;
      b.textContent = label;
      return b;
    }));
    box.hidden = !list;
    if (list) box.firstChild.focus(); // também rola o painel até as opções
  },
  showText(on) {
    $('textBox').hidden = !on;
    $('feelText').value = ''; // o texto nunca fica guardado
    if (on) $('feelText').focus();
  },
  showSummary(sum) {
    $('summaryBox').hidden = !sum;
    if (!sum) return;
    $('summarySaid').textContent = sum.said;
    $('summaryTips').replaceChildren(...sum.tips.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  },
});

$('choiceBox').addEventListener('click', (e) => {
  const id = e.target.closest('[data-choice]')?.dataset.choice;
  if (id) dialog.choose(id);
});
$('textBox').addEventListener('submit', (e) => {
  e.preventDefault();
  dialog.submitText($('feelText').value);
});
$('btnSkipText').addEventListener('click', () => dialog.submitText(''));

// Para a ponte só vão os 3 sinais básicos; sinais de humor não saem do app.
function sendBridge() {
  const { smile, browFrown, mouthOpen } = expression;
  publish({
    state: dialog.state,
    face: { present: isFacePresent(), ...round({ smile, browFrown, mouthOpen }) },
    pain: dialog.pain,
  });
}
const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]));

// ---------- Rosto ----------
face.addEventListener('faceFound', () => {
  cam.dataset.face = 'on';
  setStatus('Rosto detectado', 'ok');
  dialog.faceFound();
  sendBridge();
});
face.addEventListener('faceLost', () => {
  cam.dataset.face = 'off';
  if (isCameraOn()) setStatus('Procurando rosto…', 'wait');
  dialog.faceLost();
  sendBridge();
});
face.addEventListener('blendshapes', (e) => {
  expression = e.detail;
  dialog.expression(expression);
});

// Pontos do rosto só durante o scan (desenho leve, a cada 6 pontos).
function drawLoop() {
  requestAnimationFrame(drawLoop);
  if (canvas.width !== video.videoWidth && video.videoWidth) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (cam.dataset.scan !== 'on' || !lastLandmarks) return;
  ctx.fillStyle = 'rgba(79, 216, 255, .85)';
  for (let i = 0; i < lastLandmarks.length; i += 6) {
    const p = lastLandmarks[i];
    ctx.fillRect(p.x * canvas.width - 1.5, p.y * canvas.height - 1.5, 3, 3);
  }
}
requestAnimationFrame(drawLoop);

// ---------- Câmera ----------
let modelReady = null; // carrega o modelo uma vez só

let turningOn = false; // clique duplo em "Ligar câmera" não inicia a detecção duas vezes

async function turnCameraOn() {
  if (turningOn) return;
  turningOn = true;
  try { await turnCameraOnOnce(); } finally { turningOn = false; }
}

async function turnCameraOnOnce() {
  $('camNotice').hidden = true;
  $('camError').hidden = true;
  setStatus('Ligando câmera…', 'wait');
  try {
    await startCamera(video);
  } catch (err) {
    console.warn('[camera] erro:', err.name, err.message);
    return showCamError(CAMERA_ERRORS[errorKind(err)]);
  }
  cam.dataset.live = 'on';
  $('btnCamera').textContent = 'Desligar câmera';
  setStatus('Carregando detecção…', 'wait');
  try {
    modelReady ??= initFace();
    await modelReady;
  } catch (err) {
    modelReady = null;
    console.error('[face] erro ao carregar:', err);
    turnCameraOff();
    return showCamError('Não consegui carregar a detecção de rosto. Reinicie o app e tente de novo.');
  }
  if (!isCameraOn()) return; // desligaram enquanto carregava
  startFace(video);
  setStatus('Procurando rosto…', 'wait');
  dialog.cameraChanged(true);
}

function turnCameraOff() {
  stopFace();
  stopCamera(video);
  cam.dataset.live = 'off';
  cam.dataset.face = 'off';
  $('btnCamera').textContent = 'Ligar câmera';
  setStatus('Câmera desligada', 'off');
  dialog.cameraChanged(false);
}

function focusLost() {
  const el = document.activeElement;
  return !el || el === document.body || !el.offsetParent;
}

function showCamError(msg) {
  cam.dataset.live = 'off';
  $('btnCamera').textContent = 'Ligar câmera';
  $('camErrorText').textContent = msg;
  $('camError').hidden = false;
  $('btnRetry').focus();
  setStatus('Câmera indisponível', 'err');
}

$('btnConsent').addEventListener('click', turnCameraOn);
$('btnRetry').addEventListener('click', turnCameraOn);
// O aviso fica visível no painel da câmera antes do primeiro pedido.
$('btnCamera').addEventListener('click', () => (isCameraOn() ? turnCameraOff() : turnCameraOn()));

// ---------- Escala de dor e botões ----------
$('painBox').addEventListener('click', (e) => {
  const n = Number(e.target.dataset?.pain);
  if (n) dialog.answer(n);
});
$('btnRestart').addEventListener('click', () => dialog.restart());

$('btnMute').addEventListener('click', () => {
  const muted = !speech.isMuted();
  speech.setMuted(muted);
  setSpeaking(false);
  $('btnMute').dataset.muted = String(muted); // o texto já diz o estado; aria-pressed + texto trocando confunde o leitor de tela
  $('btnMute').textContent = muted ? 'Som desligado' : 'Som ligado';
});

speech.initSpeech(() => {
  const note = $('voiceNote');
  note.hidden = speech.hasVoice();
  note.textContent = 'Sem voz em português neste computador: o Zelo vai responder só em texto.';
  console.log('[speech] voz:', speech.voiceName() || 'nenhuma (modo texto)');
});

// ---------- Debug (Ctrl+D) ----------
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key.toLowerCase() === 'd') {
    e.preventDefault();
    $('debug').hidden = !$('debug').hidden;
  }
});
$('debug').addEventListener('click', (e) => {
  const mood = e.target.dataset?.mood;
  if (mood) setMood(mood);
});
setInterval(() => {
  if ($('debug').hidden) return;
  $('debugInfo').textContent =
    `diálogo: ${dialog.state}\nzelo: ${getZeloState()}\nrosto: ${isFacePresent()}\n` +
    `sorriso: ${expression.smile.toFixed(2)}\nfranzido: ${expression.browFrown.toFixed(2)}\n` +
    `boca aberta: ${expression.mouthOpen.toFixed(2)}\nolhos fechando: ${expression.eyesClosed.toFixed(2)}\nboca p/ baixo: ${expression.mouthDown.toFixed(2)}\nsobrancelha int.: ${expression.browInnerUp.toFixed(2)}\nvoz: ${speech.voiceName() || "—"}`;
}, 200);

$("btnForceCheckin").addEventListener("click", () => { dialog.debugForceCheckin(); console.log("[debug] check-in forçado no próximo scan"); });

dialog.start();
