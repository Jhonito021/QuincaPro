
import db from '../../config/sqlite.js';

import { ROLES } from '../../constants/roles.js';

/**
 * Colonnes publiques des utilisateurs.
 *
 * Le mot de passe haché ne doit jamais être
 * retourné par les méthodes de consultation.
 */
const PUBLIC_COLUMNS = `
    id,
    name,
    username,
    role,
    is_active,
    last_login_at,
    created_at,
    updated_at,
    deleted_at,
    sync_status,
    synced_at
`;

/**
 * Normaliser les données SQLite.
 */
function normalizeUser(user) {
    if (!user) {
        return null;
    }

    return {
        ...user,
        is_active: Boolean(user.is_active)
    };
}

/**
 * Récupérer un utilisateur par son ID.
 */
export function findUserById(id) {
    const user = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
    `).get(id);

    return normalizeUser(user);
}

/**
 * Récupérer un utilisateur par son identifiant.
 */
export function findUserByUsername(username) {
    const user = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM users
        WHERE username = ?
          AND deleted_at IS NULL
    `).get(username);

    return normalizeUser(user);
}

/**
 * Vérifier si un identifiant est déjà utilisé.
 *
 * Les identifiants des comptes supprimés
 * restent réservés.
 */
export function usernameExists(
    username,
    excludeId = null
) {
    let sql = `
        SELECT 1
        FROM users
        WHERE username = ?
    `;

    const params = [username];

    if (excludeId !== null) {
        sql += ' AND id != ?';

        params.push(excludeId);
    }

    sql += ' LIMIT 1';

    return Boolean(
        db.prepare(sql).get(...params)
    );
}

/**
 * Récupérer les utilisateurs avec pagination.
 */
export function findAllUsers({
    page = 1,
    limit = 20,
    offset = 0,
    search = '',
    role = '',
    status = 'all'
} = {}) {
    const conditions = [
        'deleted_at IS NULL'
    ];

    const params = [];

    if (search) {
        const escapedSearch = search.replace(
            /[\\%_]/g,
            character => `\\${character}`
        );

        conditions.push(`
            (
                name LIKE ? ESCAPE '\\'
                OR username LIKE ? ESCAPE '\\'
            )
        `);

        params.push(
            `%${escapedSearch}%`,
            `%${escapedSearch}%`
        );
    }

    if (role) {
        conditions.push('role = ?');

        params.push(role);
    }

    if (status === 'active') {
        conditions.push('is_active = 1');
    }

    if (status === 'inactive') {
        conditions.push('is_active = 0');
    }

    const where = conditions.join(' AND ');

    const total = db.prepare(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE ${where}
    `).get(...params).total;

    const users = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM users
        WHERE ${where}
        ORDER BY created_at DESC, id ASC
        LIMIT ? OFFSET ?
    `).all(
        ...params,
        limit,
        offset
    );

    return {
        data: users.map(normalizeUser),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

/**
 * Créer un utilisateur.
 *
 * Le mot de passe doit être haché
 * avant l'appel de cette méthode.
 */
export function createUser({
    id,
    name,
    username,
    password_hash,
    role = ROLES.CASHIER,
    is_active = true
}) {
    db.prepare(`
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
        )
        VALUES (
            ?, ?, ?, ?, ?, ?,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP,
            'pending'
        )
    `).run(
        id,
        name,
        username,
        password_hash,
        role,
        is_active ? 1 : 0
    );

    return findUserById(id);
}

/**
 * Modifier les informations d'un utilisateur.
 */
export function updateUser(id, data) {
    const fields = [];

    const params = [];

    const allowedFields = [
        'name',
        'username',
        'role'
    ];

    for (const field of allowedFields) {
        if (Object.hasOwn(data, field)) {
            fields.push(`${field} = ?`);

            params.push(data[field]);
        }
    }

    if (fields.length === 0) {
        return findUserById(id);
    }

    fields.push(
        'updated_at = CURRENT_TIMESTAMP',
        "sync_status = 'pending'"
    );

    const result = db.prepare(`
        UPDATE users
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(
        ...params,
        id
    );

    return result.changes > 0
        ? findUserById(id)
        : null;
}

/**
 * Activer ou désactiver un compte.
 */
export function updateUserStatus(id, isActive) {
    const result = db.prepare(`
        UPDATE users
        SET
            is_active = ?,
            updated_at = CURRENT_TIMESTAMP,
            sync_status = 'pending'
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(
        isActive ? 1 : 0,
        id
    );

    return result.changes > 0
        ? findUserById(id)
        : null;
}

/**
 * Modifier le mot de passe haché.
 */
export function updateUserPassword(
    id,
    passwordHash
) {
    const result = db.prepare(`
        UPDATE users
        SET
            password_hash = ?,
            updated_at = CURRENT_TIMESTAMP,
            sync_status = 'pending'
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(
        passwordHash,
        id
    );

    return result.changes > 0;
}

/**
 * Supprimer logiquement un utilisateur.
 *
 * Le compte reste dans la base pour
 * préserver les historiques et la synchronisation.
 */
export function softDeleteUser(id) {
    const result = db.prepare(`
        UPDATE users
        SET
            is_active = 0,
            deleted_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP,
            sync_status = 'pending'
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(id);

    return result.changes > 0;
}

/**
 * Compter les administrateurs actifs.
 */
export function countActiveAdmins() {
    return db.prepare(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE role = ?
          AND is_active = 1
          AND deleted_at IS NULL
    `).get(ROLES.ADMIN).total;
}

/**
 * Récupérer les statistiques utilisateurs.
 */
export function getUserStats() {
    const stats = db.prepare(`
        SELECT
            COUNT(*) AS total,

            COALESCE(SUM(
                CASE WHEN is_active = 1
                THEN 1 ELSE 0 END
            ), 0) AS active,

            COALESCE(SUM(
                CASE WHEN is_active = 0
                THEN 1 ELSE 0 END
            ), 0) AS inactive,

            COALESCE(SUM(
                CASE WHEN role = 'admin'
                THEN 1 ELSE 0 END
            ), 0) AS admins,

            COALESCE(SUM(
                CASE WHEN role = 'cashier'
                THEN 1 ELSE 0 END
            ), 0) AS cashiers

        FROM users
        WHERE deleted_at IS NULL
    `).get();

    return stats;
}
