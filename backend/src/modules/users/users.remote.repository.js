
import pool from '../../config/mysql.js';

import { ROLES } from '../../constants/roles.js';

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
 * Rechercher par ID.
 */
export async function findUserById(
    id,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
    `, [id]);

    return normalizeUser(rows[0]);
}

/**
 * Rechercher par identifiant.
 */
export async function findUserByUsername(
    username,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM users
        WHERE username = ?
          AND deleted_at IS NULL
    `, [username]);

    return normalizeUser(rows[0]);
}

/**
 * Vérifier l'unicité de l'identifiant.
 */
export async function usernameExists(
    username,
    excludeId = null,
    connection = pool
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

    const [rows] = await connection.execute(
        sql,
        params
    );

    return rows.length > 0;
}

/**
 * Liste, recherche, filtres et pagination.
 */
export async function findAllUsers({
    page = 1,
    limit = 20,
    offset = 0,
    search = '',
    role = '',
    status = 'all'
} = {}, connection = pool) {
    const conditions = [
        'deleted_at IS NULL'
    ];

    const params = [];

    if (search) {
        const escapedSearch = search.replace(
            /[!%_]/g,
            character => `!${character}`
        );

        conditions.push(`
            (
                name LIKE ? ESCAPE '!'
                OR username LIKE ? ESCAPE '!'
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

    const [countRows] = await connection.execute(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE ${where}
    `, params);

    const total = Number(countRows[0].total);

    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM users
        WHERE ${where}
        ORDER BY created_at DESC, id ASC
        LIMIT ? OFFSET ?
    `, [
        ...params,
        limit,
        offset
    ]);

    return {
        data: rows.map(normalizeUser),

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
 */
export async function createUser({
    id,
    name,
    username,
    password_hash,
    role = ROLES.CASHIER,
    is_active = true
}, connection = pool) {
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
        )
        VALUES (
            ?, ?, ?, ?, ?, ?,
            UTC_TIMESTAMP(),
            UTC_TIMESTAMP(),
            'synced',
            UTC_TIMESTAMP()
        )
    `, [
        id,
        name,
        username,
        password_hash,
        role,
        is_active ? 1 : 0
    ]);

    return findUserById(id, connection);
}

/**
 * Modifier les informations.
 */
export async function updateUser(
    id,
    data,
    connection = pool
) {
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
        return findUserById(id, connection);
    }

    fields.push(
        'updated_at = UTC_TIMESTAMP()',
        "sync_status = 'synced'",
        'synced_at = UTC_TIMESTAMP()'
    );

    await connection.execute(`
        UPDATE users
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `, [
        ...params,
        id
    ]);

    return findUserById(id, connection);
}

/**
 * Modifier le statut.
 */
export async function updateUserStatus(
    id,
    isActive,
    connection = pool
) {
    await connection.execute(`
        UPDATE users
        SET
            is_active = ?,
            updated_at = UTC_TIMESTAMP(),
            sync_status = 'synced',
            synced_at = UTC_TIMESTAMP()
        WHERE id = ?
          AND deleted_at IS NULL
    `, [
        isActive ? 1 : 0,
        id
    ]);

    return findUserById(id, connection);
}

/**
 * Modifier le mot de passe haché.
 */
export async function updateUserPassword(
    id,
    passwordHash,
    connection = pool
) {
    const [result] = await connection.execute(`
        UPDATE users
        SET
            password_hash = ?,
            updated_at = UTC_TIMESTAMP(),
            sync_status = 'synced',
            synced_at = UTC_TIMESTAMP()
        WHERE id = ?
          AND deleted_at IS NULL
    `, [
        passwordHash,
        id
    ]);

    return result.affectedRows > 0;
}

/**
 * Suppression logique.
 */
export async function softDeleteUser(
    id,
    connection = pool
) {
    const [result] = await connection.execute(`
        UPDATE users
        SET
            is_active = 0,
            deleted_at = UTC_TIMESTAMP(),
            updated_at = UTC_TIMESTAMP(),
            sync_status = 'synced',
            synced_at = UTC_TIMESTAMP()
        WHERE id = ?
          AND deleted_at IS NULL
    `, [id]);

    return result.affectedRows > 0;
}

/**
 * Compter les administrateurs actifs.
 */
export async function countActiveAdmins(
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE role = ?
          AND is_active = 1
          AND deleted_at IS NULL
    `, [ROLES.ADMIN]);

    return Number(rows[0].total);
}

/**
 * Statistiques utilisateurs.
 */
export async function getUserStats(
    connection = pool
) {
    const [rows] = await connection.execute(`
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
    `);

    return Object.fromEntries(
        Object.entries(rows[0]).map(
            ([key, value]) => [
                key,
                Number(value)
            ]
        )
    );
}
