// Fala em pt-BR com speechSynthesis (vozes locais do sistema). Sem voz pt: só texto.
const synth = window.speechSynthesis;
let voice = null;
let muted = false;
let onChange = () => {};

function pickVoice() {
  const voices = synth ? synth.getVoices() : [];
  const local = (v) => (v.localService ? 0 : 1); // prefere voz instalada no PC (offline)
  voice =
    voices.filter((v) => v.lang.toLowerCase() === 'pt-br').sort((a, b) => local(a) - local(b))[0] ||
    voices.filter((v) => v.lang.toLowerCase().startsWith('pt')).sort((a, b) => local(a) - local(b))[0] ||
    null;
  onChange();
}

export function initSpeech(changed) {
  onChange = changed || onChange;
  if (!synth) return onChange();
  pickVoice();
  synth.addEventListener('voiceschanged', pickVoice);
}

export const hasVoice = () => !!voice;
export const voiceName = () => (voice ? voice.name : '');
export const isMuted = () => muted;

export function setMuted(v) {
  muted = v;
  if (muted) cancel();
}

export function cancel() {
  if (synth) synth.cancel();
}

// Fala o texto. Chama onStart/onEnd mesmo sem voz ou no mudo, para o resto do app seguir igual.
export function speak(text, { onStart = () => {}, onEnd = () => {} } = {}) {
  cancel();
  if (muted || !voice) {
    onStart();
    setTimeout(onEnd, Math.min(4000, 600 + text.length * 45)); // tempo de leitura aproximado
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 1.02;
  u.onstart = onStart;
  u.onend = onEnd;
  u.onerror = onEnd;
  synth.speak(u);
}
