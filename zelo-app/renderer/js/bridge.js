// Ponte para a Fase 2 (ESP32). Por enquanto só monta o pacote e mostra no console.
let last = '';

export function publish({ state, face, pain }) {
  const packet = { state, face, pain };
  const json = JSON.stringify(packet);
  if (json === last) return; // só registra quando muda
  last = json;
  console.log('[bridge]', json);
  return packet;
}
