
import { app, ipcMain } from 'electron';

import { getStoragePaths } from './storage.js';
import { getLocalOrigin } from './backend.js';

const isDevelopment = !app.isPackaged;

// Origine autorisée selon l'environnement
const ALLOWED_ORIGIN = isDevelopment
    ? 'http://localhost:5173'
    : getLocalOrigin();

// Vérification de l'émetteur IPC
function validateSender(event) {

    const frame = event.senderFrame;

    // Autoriser uniquement la fenêtre principale
    if (
        !frame ||
        frame !== event.sender.mainFrame
    ) {

        throw new Error(
            'Requête IPC non autorisée.'
        );
    }

    let senderUrl;

    try {

        senderUrl = new URL(frame.url);

    } catch {

        throw new Error(
            'Adresse IPC invalide.'
        );
    }

    // Vérifier l'origine
    if (senderUrl.origin !== ALLOWED_ORIGIN) {

        throw new Error(
            'Origine IPC non autorisée.'
        );
    }

    // Vérifier le chemin du frontend
    if (senderUrl.pathname !== '/') {

        throw new Error(
            'Chemin IPC non autorisé.'
        );
    }
}

// Enregistrement des canaux IPC
export function registerIpcHandlers() {

    // Informations de l'application
    ipcMain.handle('app:get-info', (event) => {

        validateSender(event);

        return {

            name: 'QuincaPro',

            version: app.getVersion(),

            platform: process.platform,

            architecture: process.arch,

            isDevelopment,

            isPackaged: app.isPackaged

        };
    });

    // Informations du stockage local
    ipcMain.handle('storage:get-paths', (event) => {

        validateSender(event);

        return getStoragePaths();

    });

    console.log(
        '[IPC] Canaux de communication initialisés.'
    );

    console.log(
        `[IPC] Origine autorisée : ${ALLOWED_ORIGIN}`
    );
}

// Suppression des canaux IPC
export function unregisterIpcHandlers() {

    ipcMain.removeHandler('app:get-info');

    ipcMain.removeHandler('storage:get-paths');

    console.log(
        '[IPC] Canaux de communication supprimés.'
    );
}
