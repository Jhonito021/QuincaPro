
import app from './app.js';
import env from './config/env.js';
import db from './config/sqlite.js';

import { runMigrations } from './database/sqlite/migrate.js';

// Fermeture de la base de données
const closeDatabase = () => {
    if (db.open) {
        db.close();
        console.log('[SQLite] Connexion fermée.');
    }
};

// Exécution automatique des migrations
try {
    console.log('[Migration] Vérification des migrations SQLite...');

    runMigrations();

} catch (error) {
    console.error('[Migration] Erreur :', error.message);

    closeDatabase();
    process.exit(1);
}

// Démarrage du serveur local
const server = app.listen(
    env.LOCAL_PORT,
    env.LOCAL_HOST,
    () => {
        console.log('========================================');
        console.log(`  ${env.APP_NAME} - Backend local`);
        console.log('========================================');
        console.log(`  Serveur : http://${env.LOCAL_HOST}:${env.LOCAL_PORT}`);
        console.log(`  Version : ${env.APP_VERSION}`);
        console.log(`  Mode    : ${env.NODE_ENV}`);
        console.log('  SQLite  : Connectée');
        console.log('  Migration : À jour');
        console.log('  Statut  : En ligne');
        console.log('========================================');
    }
);

// Gestion des erreurs du serveur
server.on('error', (error) => {
    console.error('Erreur du serveur :', error.message);

    closeDatabase();
    process.exit(1);
});

// Arrêt propre du serveur
let isShuttingDown = false;

const shutdown = (signal) => {

    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(`\nSignal ${signal} reçu.`);
    console.log('Arrêt du serveur QuincaPro...');

    server.close((error) => {

        closeDatabase();

        if (error) {
            console.error(error.message);
            process.exit(1);
        }

        console.log('Serveur arrêté correctement.');
        process.exit(0);
    });
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
