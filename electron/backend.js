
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
let backendReady = false;
let backendError = null;
let backendStopPromise = null;

// Adresse du serveur local
export function getLocalOrigin() {

    return LOCAL_ORIGIN;
}

// Vérifier la disponibilité du backend
export function isBackendReady() {

    return (
        backendProcess !== null &&
        backendReady &&
        !backendStopPromise
    );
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

    if (backendStopPromise) {

        throw new Error(
            'Le backend est en cours de fermeture.'
        );
    }

    if (backendProcess) {

        return backendProcess;
    }

    backendReady = false;
    backendError = null;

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

    // Vérifier le frontend compilé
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

    // Générer le jeton local
    const localToken = generateLocalToken();

    try {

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

    const currentProcess = backendProcess;

    // Journaux du backend
    currentProcess.stdout?.on('data', (data) => {

        console.log(
            `[Backend] ${data.toString().trim()}`
        );
    });

    currentProcess.stderr?.on('data', (data) => {

        console.error(
            `[Backend] ${data.toString().trim()}`
        );
    });

    // Démarrage du processus
    currentProcess.on('spawn', () => {

        console.log(
            '[Electron] Processus backend créé.'
        );

        console.log(
            `[SQLite] Base utilisée : ${databasePath}`
        );
    });

    // Réception des messages privés
    currentProcess.on('message', (message) => {

        if (
            backendProcess !== currentProcess ||
            backendStopPromise
        ) {

            return;
        }

        if (message?.type === 'backend:ready') {

            const isValid =
                message.application === 'QuincaPro' &&
                message.version === app.getVersion() &&
                message.host === LOCAL_HOST &&
                message.port === LOCAL_PORT &&
                message.pid === currentProcess.pid;

            if (!isValid) {

                backendReady = false;

                backendError = new Error(
                    'Identité du backend invalide.'
                );

                currentProcess.kill();

                return;
            }

            backendReady = true;

            console.log(
                '[Sécurité] Identité du backend vérifiée.'
            );

            console.log(
                `[API] Disponible : ${LOCAL_ORIGIN}`
            );
        }

        if (message?.type === 'backend:error') {

            backendReady = false;

            backendError = new Error(
                `Erreur backend : ${message.code || 'UNKNOWN'}`
            );
        }
    });

    // Arrêt du processus
    currentProcess.on('exit', (code) => {

        console.log(
            `[Electron] Backend arrêté. Code : ${code}`
        );

        if (backendProcess === currentProcess) {

            backendProcess = null;

            backendReady = false;

            clearLocalToken();
        }
    });

    return currentProcess;
}

// Arrêter proprement le backend
export function stopBackend(timeout = 15000) {

    backendReady = false;

    // Éviter plusieurs demandes d'arrêt
    if (backendStopPromise) {

        return backendStopPromise;
    }

    if (!backendProcess) {

        clearLocalToken();

        return Promise.resolve();
    }

    const currentProcess = backendProcess;

    backendStopPromise = new Promise((resolve, reject) => {

        let shutdownTimer = null;
        let forceTimer = null;

        let forcedShutdown = false;

        function cleanup() {

            clearTimeout(shutdownTimer);
            clearTimeout(forceTimer);

            currentProcess.removeListener(
                'exit',
                onExit
            );
        }

        function onExit(code) {

            cleanup();

            if (code === 0 && !forcedShutdown) {

                console.log(
                    '[Electron] Backend fermé proprement.'
                );

            } else {

                console.warn(
                    `[Electron] Backend fermé. Code : ${code}`
                );
            }

            resolve();
        }

        function forceShutdown() {

            if (forcedShutdown) {

                return;
            }

            forcedShutdown = true;

            clearTimeout(shutdownTimer);

            console.warn(
                '[Electron] Arrêt forcé du backend.'
            );

            forceTimer = setTimeout(() => {

                cleanup();

                reject(
                    new Error(
                        "Impossible de confirmer l'arrêt du backend."
                    )
                );

            }, 3000);

            try {

                currentProcess.kill();

            } catch (error) {

                cleanup();

                reject(error);
            }
        }

        // Attendre la fermeture effective
        currentProcess.once('exit', onExit);

        // Arrêt forcé si le délai est dépassé
        shutdownTimer = setTimeout(
            forceShutdown,
            timeout
        );

        try {

            console.log(
                '[Electron] Demande d’arrêt propre du backend...'
            );

            currentProcess.postMessage({

                type: 'backend:shutdown'

            });

        } catch (error) {

            console.error(
                '[Electron] Erreur de communication :',
                error.message
            );

            forceShutdown();
        }

    }).finally(() => {

        backendStopPromise = null;

    });

    return backendStopPromise;
}

// Attendre la disponibilité du backend
export async function waitForBackend(timeout = 30000) {

    const startedAt = Date.now();

    const currentProcess = backendProcess;

    if (!currentProcess) {

        throw new Error(
            'Le processus backend est introuvable.'
        );
    }

    while (Date.now() - startedAt < timeout) {

        if (backendError) {

            throw backendError;
        }

        if (backendProcess !== currentProcess) {

            throw new Error(
                'Le processus backend est arrêté.'
            );
        }

        if (backendStopPromise) {

            throw new Error(
                'Le backend est en cours de fermeture.'
            );
        }

        // Ne jamais envoyer le jeton avant
        // la réception du signal privé
        if (backendReady) {

            try {

                const response = await fetch(

                    `${LOCAL_ORIGIN}/api/health`,

                    {

                        headers: {

                            'X-QuincaPro-Token':
                                getLocalToken()

                        },

                        redirect: 'error',

                        signal: AbortSignal.timeout(1000)

                    }
                );

                if (response.ok) {

                    const data = await response.json();

                    if (
                        backendProcess === currentProcess &&
                        isBackendReady() &&
                        data.success === true &&
                        data.application === 'QuincaPro' &&
                        data.version === app.getVersion()
                    ) {

                        console.log(
                            '[Sécurité] API locale vérifiée.'
                        );

                        return true;
                    }
                }

            } catch {
                // Attendre la disponibilité de l'API
            }
        }

        await new Promise((resolve) => {

            setTimeout(resolve, 250);

        });
    }

    backendReady = false;

    throw new Error(
        'Le backend local ne répond pas.'
    );
}
