
import pool from '../../config/mysql.js';

/**
 * Rechercher un utilisateur par son identifiant de connexion.
 */
export async function findUserByUsername(username) {
    const [rows] = await pool.execute(`
        SELECT *
        FROM users
        WHERE username = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [username]);

    return rows[0] ?? null;
}

/**
 * Rechercher un utilisateur par son UUID.
 */
export async function findUserById(id) {
    const [rows] = await pool.execute(`
        SELECT *
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [id]);

    return rows[0] ?? null;
}

/**
 * Créer un utilisateur dans la base distante.
 */
export async function createUser(user) {
    await pool.execute(`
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
            ?, ?, ?, ?, ?, ?,
            UTC_TIMESTAMP(),
            UTC_TIMESTAMP(),
            'synced',
            UTC_TIMESTAMP()
        )
    `, [
        user.id,
        user.name,
        user.username,
        user.password_hash,
        user.role ?? 'cashier',
        user.is_active ?? 1
    ]);

    return findUserById(user.id);
}

/**
 * Enregistrer la dernière connexion distante.
 */
export async function updateLastLogin(id) {
    const [result] = await pool.execute(`
        UPDATE users
        SET last_login_at = UTC_TIMESTAMP()
        WHERE id = ?
          AND is_active = 1
          AND deleted_at IS NULL
    `, [id]);

    return result.affectedRows > 0;
}

/**
 * Compter les utilisateurs non supprimés.
 */
export async function countUsers() {
    const [rows] = await pool.execute(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE deleted_at IS NULL
    `);

    return Number(rows[0].total);
}
