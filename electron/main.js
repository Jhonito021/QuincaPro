
import {
    app,
    BrowserWindow,
    Menu,
    dialog
} from 'electron';

import path from 'node:path';

import { fileURLToPath } from 'node:url';

import {
    startBackend,
    stopBackend,
    waitForBackend,
    getLocalOrigin
} from './backend.js';

import {
    registerIpcHandlers,
    unregisterIpcHandlers
} from './ipc.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDevelopment = !app.isPackaged;

const FRONTEND_URL = isDevelopment
    ? 'http://localhost:5173'
    : getLocalOrigin();

let mainWindow = null;

// Création de la fenêtre principale
function createMainWindow() {

    mainWindow = new BrowserWindow({

        title: 'QuincaPro',

        width: 1440,
        height: 900,

        minWidth: 1024,
        minHeight: 650,

        center: true,
        show: false,

        resizable: true,
        maximizable: true,
        minimizable: true,
        fullscreenable: true,

        backgroundColor: '#F5F5F7',

        autoHideMenuBar: true,

        webPreferences: {

            preload: path.join(
                __dirname,
                'preload.js'
            ),

            nodeIntegration: false,

            contextIsolation: true,

            sandbox: true,

            webSecurity: true,

            allowRunningInsecureContent: false,

            devTools: isDevelopment

        }
    });

    // Supprimer le menu Electron
    Menu.setApplicationMenu(null);

    // Bloquer les nouvelles fenêtres
    mainWindow.webContents.setWindowOpenHandler(() => {

        return {
            action: 'deny'
        };
    });

    // Bloquer les navigations non autorisées
    mainWindow.webContents.on(
        'will-navigate',
        (event) => {

            event.preventDefault();

        }
    );

    // Bloquer les redirections non autorisées
    mainWindow.webContents.on(
        'will-redirect',
        (event) => {

            event.preventDefault();

        }
    );

    // Afficher la fenêtre lorsqu'elle est prête
    mainWindow.once('ready-to-show', () => {

        mainWindow.maximize();

        mainWindow.show();

    });

    // Charger le frontend
    mainWindow.loadURL(FRONTEND_URL)
        .catch((error) => {

            console.error(
                '[Electron] Erreur de chargement :',
                error
            );

            dialog.showErrorBox(
                'Erreur QuincaPro',
                "Impossible de charger l'interface."
            );

            app.quit();

        });

    // Fermeture de la fenêtre
    mainWindow.on('closed', () => {

        mainWindow = null;

    });
}

// Initialisation de l'application
async function initializeApplication() {

    try {

        app.setAppUserModelId(
            'com.quincapro.desktop'
        );

        // Initialiser les communications IPC
        registerIpcHandlers();

        // Démarrer le backend embarqué en production
        if (!isDevelopment) {

            console.log(
                '[QuincaPro] Démarrage du backend local...'
            );

            startBackend();

            await waitForBackend();

            console.log(
                '[QuincaPro] Backend local disponible.'
            );
        }

        console.log(
            `[QuincaPro] Frontend : ${FRONTEND_URL}`
        );

        // Créer la fenêtre principale
        createMainWindow();

        app.on('activate', () => {

            if (
                BrowserWindow.getAllWindows().length === 0
            ) {

                createMainWindow();

            }
        });

    } catch (error) {

        console.error(
            '[QuincaPro] Erreur de démarrage :',
            error
        );

        dialog.showErrorBox(
            'Erreur de démarrage',
            error.message ||
            'Impossible de démarrer QuincaPro.'
        );

        app.quit();

    }
}

// Empêcher plusieurs instances simultanées
const hasSingleInstanceLock =
    app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {

    app.quit();

} else {

    app.on('second-instance', () => {

        if (mainWindow) {

            if (mainWindow.isMinimized()) {

                mainWindow.restore();

            }

            mainWindow.focus();

        }
    });

    // Démarrage de l'application
    app.whenReady()
        .then(initializeApplication);

    // Nettoyage avant fermeture
    app.on('before-quit', () => {

        unregisterIpcHandlers();

        if (!isDevelopment) {

            stopBackend();

        }
    });

    // Fermer l'application
    app.on('window-all-closed', () => {

        if (process.platform !== 'darwin') {

            app.quit();

        }
    });
}
