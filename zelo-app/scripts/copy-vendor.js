// Copia MediaPipe (bundle + wasm) e o modelo para renderer/vendor/, para o app rodar offline.
// Roda no `npm install` (postinstall). Rede só aqui, uma vez, se o modelo ainda não existir.
const fs = require('fs');
const path = require('path');
const https = require('https');

const root = path.join(__dirname, '..');
const pkg = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision');
const vendor = path.join(root, 'renderer', 'vendor');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const modelPath = path.join(vendor, 'face_landmarker.task');

fs.mkdirSync(path.join(vendor, 'wasm'), { recursive: true });
fs.copyFileSync(path.join(pkg, 'vision_bundle.mjs'), path.join(vendor, 'vision_bundle.mjs'));
for (const f of fs.readdirSync(path.join(pkg, 'wasm'))) {
  fs.copyFileSync(path.join(pkg, 'wasm', f), path.join(vendor, 'wasm', f));
}
console.log('[vendor] bundle e wasm copiados');

// Fonte Nunito (OFL), arquivo local: nada de fonte da internet.
const fontSrc = path.join(root, 'node_modules', '@fontsource-variable', 'nunito', 'files');
fs.mkdirSync(path.join(vendor, 'fonts'), { recursive: true });
for (const f of ['nunito-latin-wght-normal.woff2', 'nunito-latin-ext-wght-normal.woff2']) {
  fs.copyFileSync(path.join(fontSrc, f), path.join(vendor, 'fonts', f));
}
fs.copyFileSync(path.join(root, 'node_modules', '@fontsource-variable', 'nunito', 'LICENSE'), path.join(vendor, 'fonts', 'OFL.txt'));
console.log('[vendor] fonte Nunito copiada');

if (fs.existsSync(modelPath) && fs.statSync(modelPath).size > 1e6) {
  console.log('[vendor] modelo já presente');
} else {
  console.log('[vendor] baixando face_landmarker.task (uma vez)...');
  download(MODEL_URL, modelPath)
    .then(() => console.log('[vendor] modelo salvo em', modelPath))
    .catch((err) => {
      console.error('[vendor] falha ao baixar o modelo:', err.message);
      process.exitCode = 1;
    });
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return download(res.headers.location, dest).then(resolve, reject);
        }
        if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
        const tmp = dest + '.part';
        const out = fs.createWriteStream(tmp);
        res.pipe(out);
        out.on('finish', () => out.close(() => (fs.renameSync(tmp, dest), resolve())));
        out.on('error', reject);
      })
      .on('error', reject);
  });
}
