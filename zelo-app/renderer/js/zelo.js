// Personagem: troca o data-state do SVG. O CSS faz as transições (e respeita prefers-reduced-motion).
export const ZELO_STATES = ['idle', 'scan', 'curious', 'happy', 'worried', 'speaking'];

const svg = document.getElementById('zelo');
let mood = 'idle';
let speaking = false;

function render() {
  svg.dataset.state = speaking ? 'speaking' : mood;
}

// Humor de base (o que aparece quando o Zelo não está falando).
export function setMood(state) {
  if (!ZELO_STATES.includes(state)) return;
  if (state === 'speaking') return setSpeaking(true);
  mood = state;
  speaking = false;
  render();
}

export function setSpeaking(on) {
  speaking = on;
  render();
}

export const getZeloState = () => svg.dataset.state;
