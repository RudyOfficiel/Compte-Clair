'use strict';

const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const APP_NAME = 'Compte Clair';

app.setName(APP_NAME);
if (process.platform === 'win32') app.setAppUserModelId('fr.compteclair.app');

let mainWindow = null;

function createWindow() {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const iconPath = path.join(__dirname, '..', 'build', iconFile);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: APP_NAME,
    backgroundColor: '#F4F7FB',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);

    // Let the user pick where exports (JSON backup, CSV) are saved on Windows.
    session.defaultSession.on('will-download', (_event, item) => {
      const filename = item.getFilename();
      const options = {
        title: 'Enregistrer le fichier',
        defaultPath: path.join(app.getPath('downloads'), filename),
      };
      if (filename.toLowerCase().endsWith('.csv')) {
        options.filters = [{ name: 'Fichier CSV', extensions: ['csv'] }];
      } else if (filename.toLowerCase().endsWith('.json')) {
        options.filters = [{ name: 'Sauvegarde Compte Clair', extensions: ['json'] }];
      }
      item.setSaveDialogOptions(options);
    });

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
