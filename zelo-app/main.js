const { app, BrowserWindow, protocol, net, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const RENDERER = path.join(__dirname, 'renderer');

// app:// serve renderer/ com suporte a ES modules, fetch e wasm (file:// não dá fetch).
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function serveRenderer() {
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    const file = path.normalize(path.join(RENDERER, rel));
    if (!file.startsWith(RENDERER)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

function lockDown(ses) {
  // Só a câmera é liberada; qualquer outra permissão é negada.
  ses.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'media'));
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'media');
  // Nenhuma requisição de rede em runtime: só arquivos locais passam; o resto é bloqueado e registrado.
  ses.webRequest.onBeforeRequest((details, cb) => {
    const ok = /^(app|file|devtools|data|blob|chrome-extension):/.test(details.url);
    if (!ok) console.log('[rede-bloqueada]', details.url);
    cb({ cancel: !ok });
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 900,
    minHeight: 620,
    title: 'Zelo',
    backgroundColor: '#0d1420',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // Encaminha o console do renderer para o terminal (útil para testar).
  win.webContents.on('console-message', (e) => console.log('[renderer]', e.message));
  win.loadURL('app://zelo/index.html');
}

app.whenReady().then(() => {
  serveRenderer();
  lockDown(session.defaultSession);
  createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
