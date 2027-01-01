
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
    getLocalOrigin,
    isBackendReady
} from './backend.js';

import {
    registerIpcHandlers,
    unregisterIpcHandlers
} from './ipc.js';

import {
    configureApiSecurity
} from './apiSecurity.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDevelopment = !app.isPackaged;

const FRONTEND_URL = isDevelopment
    ? 'http://localhost:5173'
    : getLocalOrigin();

let mainWindow = null;

let isQuitting = false;

let shutdownCompleted = false;

// Création de la fenêtre principale
function createMainWindow() {

    if (isQuitting) {

        return;
    }

    // Vérifier le backend en production
    if (!isDevelopment && !isBackendReady()) {

        throw new Error(
            "Le backend local n'est pas disponible."
        );
    }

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

    // Activer la protection HTTP en production
    if (!isDevelopment) {

        configureApiSecurity(mainWindow);

        console.log(
            '[Sécurité] Protection API activée.'
        );
    }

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

    // Bloquer les redirections
    mainWindow.webContents.on(
        'will-redirect',
        (event) => {

            event.preventDefault();

        }
    );

    // Afficher la fenêtre
    mainWindow.once('ready-to-show', () => {

        if (
            mainWindow &&
            !mainWindow.isDestroyed() &&
            !isQuitting
        ) {

            mainWindow.maximize();

            mainWindow.show();
        }

    });

    // Charger le frontend
    mainWindow.loadURL(FRONTEND_URL)
        .catch((error) => {

            if (isQuitting) {

                return;
            }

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

// Gestion des erreurs de démarrage
function handleStartupError(error) {

    if (isQuitting) {

        return;
    }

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

// Initialisation de l'application
async function initializeApplication() {

    try {

        if (isQuitting) {

            return;
        }

        app.setAppUserModelId(
            'com.quincapro.desktop'
        );

        // Initialiser les communications IPC
        registerIpcHandlers();

        // Démarrer le backend embarqué
        if (!isDevelopment) {

            console.log(
                '[QuincaPro] Démarrage du backend local...'
            );

            startBackend();

            await waitForBackend();

            console.log(
                '[QuincaPro] Backend local vérifié.'
            );
        }

        if (isQuitting) {

            return;
        }

        console.log(
            `[QuincaPro] Frontend : ${FRONTEND_URL}`
        );

        // Créer la fenêtre principale
        createMainWindow();

        app.on('activate', () => {

            if (isQuitting) {

                return;
            }

            if (
                BrowserWindow.getAllWindows().length === 0
            ) {

                try {

                    createMainWindow();

                } catch (error) {

                    handleStartupError(error);

                }
            }
        });

    } catch (error) {

        handleStartupError(error);

    }
}

// Arrêt propre de l'application
async function shutdownApplication() {

    if (isQuitting) {

        return;
    }

    isQuitting = true;

    console.log(
        '[QuincaPro] Fermeture en cours...'
    );

    try {

        // Désactiver les communications IPC
        unregisterIpcHandlers();

        // Attendre l'arrêt du backend embarqué
        if (!isDevelopment) {

            await stopBackend();

        }

        console.log(
            '[QuincaPro] Procédure de fermeture terminée.'
        );

    } catch (error) {

        console.error(
            '[QuincaPro] Erreur pendant la fermeture :',
            error.message
        );

    } finally {

        shutdownCompleted = true;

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

        if (isQuitting) {

            return;
        }

        if (mainWindow && !mainWindow.isDestroyed()) {

            if (mainWindow.isMinimized()) {

                mainWindow.restore();

            }

            mainWindow.focus();

        }
    });

    // Démarrage de l'application
    app.whenReady()
        .then(initializeApplication);

    // Intercepter la fermeture d'Electron
    app.on('before-quit', (event) => {

        // Autoriser la fermeture après le nettoyage
        if (shutdownCompleted) {

            return;
        }

        // Attendre l'arrêt du backend
        event.preventDefault();

        void shutdownApplication();

    });

    // Fermer l'application
    app.on('window-all-closed', () => {

        if (
            process.platform !== 'darwin' &&
            !isQuitting
        ) {

            app.quit();

        }
    });
}
