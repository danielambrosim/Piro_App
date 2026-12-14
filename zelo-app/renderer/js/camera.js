// Webcam: liga/desliga e traduz erros para mensagens em PT-BR.
let stream = null;

export const CAMERA_ERRORS = {
  denied: 'Acesso à câmera negado. Libere a câmera em Configurações do Windows > Privacidade > Câmera e tente de novo.',
  missing: 'Nenhuma câmera encontrada. Conecte uma webcam e tente de novo.',
  busy: 'A câmera está sendo usada por outro programa. Feche esse programa e tente de novo.',
  unknown: 'Não foi possível ligar a câmera. Tente de novo.',
};

export function errorKind(err) {
  switch (err && err.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unknown';
  }
}

export async function startCamera(video) {
  if (stream) return stream;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('sem mediaDevices'), { name: 'NotFoundError' });
  stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: 'user' },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();
  return stream;
}

// track.stop() libera o dispositivo e apaga a luz da webcam.
export function stopCamera(video) {
  if (!stream) return;
  stream.getTracks().forEach((t) => t.stop());
  console.log('[camera] trilhas paradas:', stream.getTracks().map((t) => t.readyState).join(','));
  stream = null;
  video.pause();
  video.srcObject = null;
}

export const isCameraOn = () => stream !== null;
