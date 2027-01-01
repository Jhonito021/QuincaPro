
import app from './app.js';

import env from './config/env.js';

import db from './config/sqlite.js';

import { runMigrations } from './database/sqlite/migrate.js';

let server = null;

let isShuttingDown = false;

// Canal privé avec Electron
const parentPort = process.parentPort;

// Envoyer un message au processus Electron
function notifyParent(type, payload = {}) {

    if (!parentPort) {

        return;
    }

    parentPort.postMessage({

        type,

        ...payload

    });
}

// Fermer la base SQLite
function closeDatabase() {

    if (db.open) {

        db.close();

        console.log(
            '[SQLite] Base de données fermée.'
        );
    }
}

// Arrêt propre du serveur
function shutdown(reason) {

    if (isShuttingDown) {

        return;
    }

    isShuttingDown = true;

    console.log(
        `[Serveur local] Arrêt demandé : ${reason}`
    );

    function finish(exitCode = 0) {

        try {

            closeDatabase();

        } catch (error) {

            console.error(
                '[SQLite] Erreur de fermeture :',
                error.message
            );

            exitCode = 1;
        }

        process.exit(exitCode);
    }

    if (!server || !server.listening) {

        finish();

        return;
    }

    const timeout = setTimeout(() => {

        console.error(
            '[Serveur local] Délai de fermeture dépassé.'
        );

        server.closeAllConnections();

        finish(1);

    }, 10000);

    timeout.unref();

    server.close((error) => {

        clearTimeout(timeout);

        finish(error ? 1 : 0);

    });
}

// Démarrage du serveur local
function startServer() {

    try {

        // Exécuter les migrations SQLite
        runMigrations();

        // Démarrer Express
        server = app.listen(

            env.LOCAL_PORT,

            env.LOCAL_HOST,

            () => {

                console.log(
                    `[Serveur local] ${env.LOCAL_ORIGIN}`
                );

                console.log(
                    `[Environnement] ${env.NODE_ENV}`
                );

                // Confirmer le démarrage à Electron
                notifyParent('backend:ready', {

                    application: env.APP_NAME,

                    version: env.APP_VERSION,

                    host: env.LOCAL_HOST,

                    port: env.LOCAL_PORT,

                    pid: process.pid

                });
            }
        );

        // Gestion des erreurs du serveur
        server.on('error', (error) => {

            console.error(
                '[Serveur local] Erreur :',
                error.message
            );

            notifyParent('backend:error', {

                code: error.code || 'SERVER_ERROR'

            });

            closeDatabase();

            process.exit(1);

        });

    } catch (error) {

        console.error(
            '[Serveur local] Erreur de démarrage :',
            error.message
        );

        notifyParent('backend:error', {

            code: error.code || 'STARTUP_ERROR'

        });

        closeDatabase();

        process.exit(1);
    }
}

// Écouter les commandes privées d'Electron
if (parentPort) {

    parentPort.on('message', (event) => {

        const message = event.data;

        if (message?.type === 'backend:shutdown') {

            shutdown('Electron');

        }
    });
}

// Gestion des signaux système
process.on('SIGINT', () => {

    shutdown('SIGINT');

});

process.on('SIGTERM', () => {

    shutdown('SIGTERM');

});

// Démarrer le serveur
startServer();
