
import db from '../../../config/sqlite.js';
import pool from '../../../config/mysql.js';

async function seedRemoteAdmin() {
    let connection;

    try {
        const admin = db.prepare(`
            SELECT *
            FROM users
            WHERE role = 'admin'
              AND is_active = 1
              AND deleted_at IS NULL
            ORDER BY created_at ASC
            LIMIT 1
        `).get();

        if (!admin) {
            throw new Error(
                'Aucun administrateur local actif trouvé.'
            );
        }

        connection = await pool.getConnection();

        await connection.beginTransaction();

        const [users] = await connection.execute(`
            SELECT id, username, role, password_hash,
                   is_active, deleted_at
            FROM users
            FOR UPDATE
        `);

        if (users.length > 0) {
            const existing = users.find(
                user => user.id === admin.id
            );

            if (
                !existing ||
                existing.username !== admin.username ||
                existing.role !== 'admin' ||
                existing.password_hash !== admin.password_hash ||
                Number(existing.is_active) !== 1 ||
                existing.deleted_at !== null
            ) {
                throw new Error(
                    'La base distante contient des comptes différents. Initialisation refusée.'
                );
            }

            console.log(
                '[Seeder] Administrateur déjà présent dans MySQL.'
            );

        } else {
            await connection.execute(`
                INSERT INTO users (
                    id,
                    name,
                    username,
                    password_hash,
                    role,
                    is_active,
                    created_at,
                    updated_at,
                    sync_status,
                    synced_at
                ) VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?,
                    'synced',
                    UTC_TIMESTAMP()
                )
            `, [
                admin.id,
                admin.name,
                admin.username,
                admin.password_hash,
                admin.role,
                admin.is_active,
                admin.created_at,
                admin.updated_at
            ]);
        }

        await connection.commit();

        const result = db.prepare(`
            UPDATE users
            SET sync_status = 'synced',
                synced_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND updated_at = ?
              AND username = ?
              AND password_hash = ?
              AND role = 'admin'
              AND is_active = 1
              AND deleted_at IS NULL
        `).run(
            admin.id,
            admin.updated_at,
            admin.username,
            admin.password_hash
        );

        if (result.changes !== 1) {
            throw new Error(
                'Le compte local a changé. Vérification nécessaire.'
            );
        }

        console.log(
            '[Seeder] Administrateur initialisé dans MySQL.'
        );

        console.log('[Seeder] UUID :', admin.id);
        console.log('[Seeder] Identifiant :', admin.username);
        console.log('[Seeder] Rôle :', admin.role);
        console.log('[Seeder] Synchronisation : synced');

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => {});
        }

        console.error('[Seeder] Erreur :', error.message);

        process.exitCode = 1;

    } finally {
        if (connection) {
            connection.release();
        }

        if (db.open) {
            db.close();
        }

        await pool.end();
    }
}

await seedRemoteAdmin();
