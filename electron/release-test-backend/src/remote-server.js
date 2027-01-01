
import app from './remote-app.js';
import env from './config/remote-env.js';

import {
    testConnection,
    closePool
} from './config/mysql.js';

import {
    runMigrations
} from './database/mysql/migrate.js';

// Initialisation du serveur distant
try {

    // Vérification de la connexion MySQL
    await testConnection();

    // Exécution automatique des migrations
    console.log('[MySQL Migration] Vérification des migrations...');

    await runMigrations();

} catch (error) {

    console.error(
        '[Serveur distant] Impossible de démarrer :',
        error.message
    );

    try {
        await closePool();
    } finally {
        process.exit(1);
    }
}

// Démarrage du serveur distant
const server = app.listen(
    env.REMOTE_PORT,
    env.REMOTE_HOST,
    () => {
        console.log('========================================');
        console.log(`  ${env.APP_NAME} - Backend distant`);
        console.log('========================================');
        console.log(`  Serveur : http://${env.REMOTE_HOST}:${env.REMOTE_PORT}`);
        console.log(`  Version : ${env.APP_VERSION}`);
        console.log(`  Mode    : ${env.NODE_ENV}`);
        console.log('  MySQL   : Connectée');
        console.log('  Migration : À jour');
        console.log('  Statut  : En ligne');
        console.log('========================================');
    }
);

// Gestion des erreurs du serveur
server.on('error', async (error) => {

    console.error(
        '[Serveur distant] Erreur :',
        error.message
    );

    try {
        await closePool();
    } finally {
        process.exit(1);
    }
});

// Arrêt propre du serveur
let isShuttingDown = false;

const shutdown = (signal) => {

    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(`\nSignal ${signal} reçu.`);
    console.log('Arrêt du serveur distant QuincaPro...');

    server.close(async (error) => {

        try {

            await closePool();

            if (error) {
                throw error;
            }

            console.log('Serveur distant arrêté correctement.');

            process.exit(0);

        } catch (error) {

            console.error(error.message);

            process.exit(1);
        }
    });
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
