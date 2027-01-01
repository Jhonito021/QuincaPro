
import pool from '../../config/mysql.js';

/**
 * Convertir une date ISO en DATETIME MySQL UTC.
 */
function toMySQLDate(value) {
    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new Error('Date de session invalide.');
    }

    return date.toISOString()
        .slice(0, 19)
        .replace('T', ' ');
}

/**
 * Convertir les dates MySQL en ISO UTC.
 */
function normalizeSession(session) {
    if (!session) {
        return null;
    }

    const result = { ...session };

    const dateFields = [
        'created_at',
        'expires_at',
        'last_activity_at',
        'revoked_at'
    ];

    for (const field of dateFields) {
        if (result[field]) {
            result[field] = new Date(
                result[field].replace(' ', 'T') + 'Z'
            ).toISOString();
        }
    }

    return result;
}

/**
 * Créer une session distante.
 */
export async function createSession(session) {
    await pool.execute(`
        INSERT INTO sessions (
            id,
            user_id,
            token_hash,
            created_at,
            expires_at,
            last_activity_at
        ) VALUES (
            ?, ?, ?,
            UTC_TIMESTAMP(),
            ?,
            UTC_TIMESTAMP()
        )
    `, [
        session.id,
        session.user_id,
        session.token_hash,
        toMySQLDate(session.expires_at)
    ]);

    return findSessionById(session.id);
}

/**
 * Rechercher une session par son UUID.
 */
export async function findSessionById(id) {
    const [rows] = await pool.execute(`
        SELECT *
        FROM sessions
        WHERE id = ?
        LIMIT 1
    `, [id]);

    return normalizeSession(rows[0]);
}

/**
 * Rechercher une session par le hash du jeton.
 */
export async function findSessionByTokenHash(tokenHash) {
    const [rows] = await pool.execute(`
        SELECT *
        FROM sessions
        WHERE token_hash = ?
          AND revoked_at IS NULL
          AND expires_at > UTC_TIMESTAMP()
        LIMIT 1
    `, [tokenHash]);

    return normalizeSession(rows[0]);
}

/**
 * Mettre à jour la dernière activité.
 */
export async function updateLastActivity(id) {
    const [result] = await pool.execute(`
        UPDATE sessions
        SET last_activity_at = UTC_TIMESTAMP()
        WHERE id = ?
          AND revoked_at IS NULL
          AND expires_at > UTC_TIMESTAMP()
    `, [id]);

    return result.affectedRows > 0;
}

/**
 * Révoquer une session.
 */
export async function revokeSession(
    id,
    reason = 'logout'
) {
    const [result] = await pool.execute(`
        UPDATE sessions
        SET revoked_at = UTC_TIMESTAMP(),
            revoke_reason = ?
        WHERE id = ?
          AND revoked_at IS NULL
    `, [reason, id]);

    return result.affectedRows > 0;
}

/**
 * Révoquer toutes les sessions d'un utilisateur.
 */
export async function revokeUserSessions(
    userId,
    reason = 'security'
) {
    const [result] = await pool.execute(`
        UPDATE sessions
        SET revoked_at = UTC_TIMESTAMP(),
            revoke_reason = ?
        WHERE user_id = ?
          AND revoked_at IS NULL
    `, [reason, userId]);

    return result.affectedRows;
}

/**
 * Supprimer les sessions expirées.
 */
export async function deleteExpiredSessions() {
    const [result] = await pool.execute(`
        DELETE FROM sessions
        WHERE expires_at <= UTC_TIMESTAMP()
    `);

    return result.affectedRows;
}
