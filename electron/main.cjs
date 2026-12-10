const {app, BrowserWindow, Menu, shell, session} = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');

const FIXED_PORT = 45890;
const APP_DIR = app.isPackaged ? process.resourcesPath : path.resolve(__dirname, '..');
const DIST_DIR = path.join(APP_DIR, 'dist');
const ICON_PATH = path.join(DIST_DIR, 'favicon.ico');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let server = null;
let mainWindow = null;

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const httpServer = http.createServer((req, res) => {
      try {
        const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
        const safeRelative = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
        let targetPath = path.join(DIST_DIR, safeRelative === '/' || safeRelative === '\\' ? 'index.html' : safeRelative);

        if (!targetPath.startsWith(DIST_DIR)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }

        if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
          targetPath = path.join(DIST_DIR, 'index.html');
        }

        const ext = path.extname(targetPath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {'Content-Type': contentType});
        fs.createReadStream(targetPath).pipe(res);
      } catch {
        res.writeHead(500);
        res.end('Internal Error');
      }
    });

    httpServer.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        httpServer.listen(0, '127.0.0.1', () => {
          const addr = httpServer.address();
          resolve({httpServer, port: addr.port});
        });
      } else {
        reject(err);
      }
    });

    httpServer.listen(FIXED_PORT, '127.0.0.1', () => {
      resolve({httpServer, port: FIXED_PORT});
    });
  });
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    title: 'المحكمة الاتحادية العليا — نظام أرشفة الكتب الصادرة والواردة',
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    if (url.startsWith('blob:') || url.startsWith(`http://127.0.0.1:${port}`)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1100,
          height: 780,
          autoHideMenuBar: true,
          icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
        },
      };
    }
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return {action: 'deny'};
  });

  void mainWindow.loadURL(`http://127.0.0.1:${port}/`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.setAppUserModelId('iq.gov.fsc.archive');

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    session.defaultSession.setPermissionCheckHandler(() => true);
    const {httpServer, port} = await startStaticServer();
    server = httpServer;
    createWindow(port);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(port);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (server) {
      server.close();
      server = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
