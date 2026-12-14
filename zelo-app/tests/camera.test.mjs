import { test } from 'node:test';
import assert from 'node:assert/strict';

// Câmera falsa: getUserMedia demora um pouco, como na vida real.
let calls = 0;
const track = { stopped: false, stop() { this.stopped = true; }, readyState: 'live' };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: () => { calls++; return new Promise((r) => setTimeout(() => r({ getTracks: () => [track] }), 20)); } } } });
const { startCamera, stopCamera } = await import('../renderer/js/camera.js');

test('dois pedidos ao mesmo tempo abrem a câmera uma vez só', async () => {
  const video = { srcObject: null, play: async () => {}, pause() {} };
  const [a, b] = await Promise.all([startCamera(video), startCamera(video)]);
  assert.equal(calls, 1, 'getUserMedia chamado uma vez');
  assert.equal(a, b, 'os dois recebem a mesma trilha');
  stopCamera(video);
  assert.equal(track.stopped, true, 'parar libera a trilha (luz apaga)');
});
