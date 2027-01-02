
import db from '../../config/sqlite.js';

/**
 * Rechercher un utilisateur par son identifiant de connexion.
 */
export function findUserByUsername(username) {
    return db.prepare(`
        SELECT *
        FROM users
        WHERE username = ?
          AND deleted_at IS NULL
        LIMIT 1
    `).get(username) ?? null;
}

/**
 * Rechercher un utilisateur par son UUID.
 */
export function findUserById(id) {
    return db.prepare(`
        SELECT *
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
        LIMIT 1
    `).get(id) ?? null;
}

/**
 * Créer un utilisateur dans la base locale.
 */
export function createUser(user) {
    const statement = db.prepare(`
        INSERT INTO users (
            id,
            name,
            username,
            password_hash,
            role,
            is_active,
            created_at,
            updated_at,
            sync_status
        ) VALUES (
            @id,
            @name,
            @username,
            @password_hash,
            @role,
            @is_active,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP,
            'pending'
        )
    `);

    statement.run({
        id: user.id,
        name: user.name,
        username: user.username,
        password_hash: user.password_hash,
        role: user.role ?? 'cashier',
        is_active: user.is_active ?? 1
    });

    return findUserById(user.id);
}

/**
 * Enregistrer la dernière connexion locale.
 */
export function updateLastLogin(id) {
    const result = db.prepare(`
        UPDATE users
        SET last_login_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND is_active = 1
          AND deleted_at IS NULL
    `).run(id);

    return result.changes > 0;
}

/**
 * Compter les utilisateurs non supprimés.
 */
export function countUsers() {
    const result = db.prepare(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE deleted_at IS NULL
    `).get();

    return result.total;
}
