
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pool from '../../config/mysql.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const migrationsDirectory = path.join(
    __dirname,
    'migrations'
);

export async function runMigrations() {

    const connection = await pool.getConnection();

    let executed = 0;
    let locked = false;

    try {

        // Verrouillage du système de migrations
        const [locks] = await connection.query(
            'SELECT GET_LOCK(?, 30) AS acquired',
            ['quincapro_mysql_migrations']
        );

        locked = Number(locks[0].acquired) === 1;

        if (!locked) {
            throw new Error(
                'Impossible de verrouiller les migrations MySQL.'
            );
        }

        // Création de la table de suivi
        await connection.query(`
            CREATE TABLE IF NOT EXISTS migrations (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                executed_at TIMESTAMP NOT NULL
                    DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        // Récupération des fichiers SQL
        const files = fs.readdirSync(migrationsDirectory)
            .filter(file => file.endsWith('.sql'))
            .sort();

        for (const file of files) {

            const [rows] = await connection.execute(
                'SELECT id FROM migrations WHERE name = ?',
                [file]
            );

            if (rows.length > 0) {
                continue;
            }

            const sql = fs.readFileSync(
                path.join(migrationsDirectory, file),
                'utf8'
            ).trim();

            if (!sql) {
                throw new Error(`Migration vide : ${file}`);
            }

            try {

                // Exécution de la migration
                await connection.query(sql);

                // Enregistrement de la migration
                await connection.execute(
                    'INSERT INTO migrations (name) VALUES (?)',
                    [file]
                );

                executed++;

                console.log(
                    `[MySQL Migration] Exécutée : ${file}`
                );

            } catch (error) {

                console.error(
                    `[MySQL Migration] Échec : ${file}`
                );

                throw error;
            }
        }

        if (executed === 0) {
            console.log(
                '[MySQL Migration] Aucune nouvelle migration.'
            );
        } else {
            console.log(
                `[MySQL Migration] ${executed} migration(s) exécutée(s).`
            );
        }

        return executed;

    } finally {

        try {
            if (locked) {
                await connection.query(
                    'SELECT RELEASE_LOCK(?)',
                    ['quincapro_mysql_migrations']
                );
            }
        } finally {
            connection.release();
        }
    }
}
