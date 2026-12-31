
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import db from '../../config/sqlite.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const migrationsDirectory = path.join(
    __dirname,
    'migrations'
);

export function runMigrations() {

    // Création de la table de suivi des migrations
    db.exec(`
        CREATE TABLE IF NOT EXISTS migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            executed_at TEXT NOT NULL
                DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // Récupération des fichiers SQL
    const files = fs.readdirSync(migrationsDirectory)
        .filter(file => file.endsWith('.sql'))
        .sort();

    const findMigration = db.prepare(`
        SELECT id FROM migrations
        WHERE name = ?
    `);

    const saveMigration = db.prepare(`
        INSERT INTO migrations (name)
        VALUES (?)
    `);

    let executed = 0;

    for (const file of files) {

        // Lecture du fichier de migration
        const sql = fs.readFileSync(
            path.join(migrationsDirectory, file),
            'utf8'
        );

        // Exécution dans une transaction
        const migrate = db.transaction(() => {

            if (findMigration.get(file)) {
                return false;
            }

            db.exec(sql);
            saveMigration.run(file);

            return true;
        });

        try {
            if (migrate.immediate()) {
                executed++;
                console.log(`[Migration] Exécutée : ${file}`);
            }

        } catch (error) {
            console.error(
                `[Migration] Échec : ${file}`
            );

            throw error;
        }
    }

    if (executed === 0) {
        console.log('[Migration] Aucune nouvelle migration.');
    } else {
        console.log(
            `[Migration] ${executed} migration(s) exécutée(s).`
        );
    }

    return executed;
}
