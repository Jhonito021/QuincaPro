
import { app, utilityProcess } from 'electron';

import path from 'node:path';
import fs from 'node:fs';

import { fileURLToPath } from 'node:url';

import { initializeStorage } from './storage.js';

import {
    generateLocalToken,
    getLocalToken,
    clearLocalToken
} from './security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCAL_HOST = '127.0.0.1';
const LOCAL_PORT = 3001;

const LOCAL_ORIGIN = `http://${LOCAL_HOST}:${LOCAL_PORT}`;

let backendProcess = null;

// Adresse du serveur local
export function getLocalOrigin() {

    return LOCAL_ORIGIN;
}

// Emplacement du backend
function getBackendDirectory() {

    if (app.isPackaged) {

        return path.join(
            process.resourcesPath,
            'backend'
        );
    }

    return path.resolve(
        __dirname,
        '../backend'
    );
}

// Emplacement du frontend compilé
function getFrontendDirectory() {

    if (app.isPackaged) {

        return path.join(
            process.resourcesPath,
            'frontend',
            'dist'
        );
    }

    return path.resolve(
        __dirname,
        '../frontend/dist'
    );
}

// Emplacement de la base SQLite
function getDatabasePath() {

    if (app.isPackaged) {

        const storage = initializeStorage();

        return storage.database;
    }

    return path.join(
        getBackendDirectory(),
        'data',
        'quincapro.sqlite'
    );
}

// Démarrer le backend local
export function startBackend() {

    if (backendProcess) {

        return backendProcess;
    }

    const backendDirectory = getBackendDirectory();

    const frontendDirectory = getFrontendDirectory();

    const databasePath = getDatabasePath();

    const serverPath = path.join(
        backendDirectory,
        'src',
        'local-server.js'
    );

    // Vérifier le serveur local
    if (!fs.existsSync(serverPath)) {

        throw new Error(
            'Le serveur local QuincaPro est introuvable.'
        );
    }

    // Vérifier le frontend en production
    if (app.isPackaged) {

        const indexFile = path.join(
            frontendDirectory,
            'index.html'
        );

        if (!fs.existsSync(indexFile)) {

            throw new Error(
                'Le frontend QuincaPro est introuvable.'
            );
        }
    }

    // Générer un jeton unique
    const localToken = generateLocalToken();

    try {

        // Création du processus backend
        backendProcess = utilityProcess.fork(

            serverPath,

            [],

            {

                cwd: backendDirectory,

                serviceName: 'QuincaPro Local API',

                stdio: 'pipe',

                env: {

                    ...process.env,

                    APP_NAME: 'QuincaPro',

                    APP_VERSION: app.getVersion(),

                    NODE_ENV: app.isPackaged
                        ? 'production'
                        : 'development',

                    LOCAL_HOST,

                    LOCAL_PORT: String(LOCAL_PORT),

                    LOCAL_API_TOKEN: localToken,

                    FRONTEND_URL: app.isPackaged
                        ? LOCAL_ORIGIN
                        : 'http://localhost:5173',

                    FRONTEND_DIST_PATH: frontendDirectory,

                    SQLITE_PATH: databasePath,

                    APP_LANGUAGE: 'fr',

                    APP_CURRENCY: 'MGA',

                    APP_TIMEZONE: 'Indian/Antananarivo'

                }
            }
        );

    } catch (error) {

        clearLocalToken();

        throw error;
    }

    // Journaux du backend
    backendProcess.stdout?.on('data', (data) => {

        console.log(
            `[Backend] ${data.toString().trim()}`
        );
    });

    backendProcess.stderr?.on('data', (data) => {

        console.error(
            `[Backend] ${data.toString().trim()}`
        );
    });

    // Démarrage du processus
    backendProcess.on('spawn', () => {

        console.log(
            '[Electron] Backend local démarré.'
        );

        console.log(
            `[API] Adresse : ${LOCAL_ORIGIN}`
        );

        console.log(
            `[SQLite] Base utilisée : ${databasePath}`
        );

        console.log(
            `[Frontend] Chemin : ${frontendDirectory}`
        );

        console.log(
            '[Sécurité] Jeton local initialisé.'
        );
    });

    // Arrêt du processus
    backendProcess.on('exit', (code) => {

        console.log(
            `[Electron] Backend arrêté. Code : ${code}`
        );

        backendProcess = null;

        clearLocalToken();
    });

    return backendProcess;
}

// Arrêter le backend
export function stopBackend() {

    if (!backendProcess) {

        clearLocalToken();

        return;
    }

    backendProcess.kill();
}

// Attendre la disponibilité du backend
export async function waitForBackend(timeout = 30000) {

    const startedAt = Date.now();

    while (Date.now() - startedAt < timeout) {

        if (!backendProcess) {

            throw new Error(
                'Le processus backend est arrêté.'
            );
        }

        try {

            const response = await fetch(

                `${LOCAL_ORIGIN}/api/health`,

                {

                    headers: {

                        'X-QuincaPro-Token': getLocalToken()

                    },

                    redirect: 'error',

                    signal: AbortSignal.timeout(1000)

                }
            );

            if (response.ok) {

                const data = await response.json();

                if (
                    backendProcess &&
                    data.success === true &&
                    data.application === 'QuincaPro'
                ) {

                    return true;
                }
            }

        } catch {
            // Le serveur est encore en démarrage
        }

        await new Promise((resolve) => {

            setTimeout(resolve, 500);

        });
    }

    throw new Error(
        'Le backend local ne répond pas.'
    );
}
