
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

import env from './env.js';

// Création du dossier de stockage
const databaseDirectory = path.dirname(env.SQLITE_PATH);

fs.mkdirSync(databaseDirectory, {
    recursive: true
});

// Connexion à la base de données SQLite
const db = new Database(env.SQLITE_PATH);

// Activation des clés étrangères
db.pragma('foreign_keys = ON');

// Optimisation des lectures et écritures
db.pragma('journal_mode = WAL');

// Temps d'attente en cas de verrouillage
db.pragma('busy_timeout = 5000');

// Niveau de synchronisation disque
db.pragma('synchronous = FULL');

console.log('[SQLite] Base de données connectée.');
console.log(`[SQLite] Chemin : ${env.SQLITE_PATH}`);

export default db;
