
import db from '../../config/sqlite.js';

/**
 * Créer une session locale.
 */
export function createSession(session) {
    db.prepare(`
        INSERT INTO sessions (
            id,
            user_id,
            token_hash,
            expires_at
        ) VALUES (
            @id,
            @user_id,
            @token_hash,
            @expires_at
        )
    `).run({
        id: session.id,
        user_id: session.user_id,
        token_hash: session.token_hash,
        expires_at: session.expires_at
    });

    return findSessionById(session.id);
}

/**
 * Rechercher une session par son UUID.
 */
export function findSessionById(id) {
    return db.prepare(`
        SELECT *
        FROM sessions
        WHERE id = ?
        LIMIT 1
    `).get(id) ?? null;
}

/**
 * Rechercher une session par le hash du jeton.
 */
export function findSessionByTokenHash(tokenHash) {
    return db.prepare(`
        SELECT *
        FROM sessions
        WHERE token_hash = ?
          AND revoked_at IS NULL
          AND julianday(expires_at) > julianday('now')
        LIMIT 1
    `).get(tokenHash) ?? null;
}

/**
 * Mettre à jour la dernière activité.
 */
export function updateLastActivity(id) {
    const result = db.prepare(`
        UPDATE sessions
        SET last_activity_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND revoked_at IS NULL
          AND julianday(expires_at) > julianday('now')
    `).run(id);

    return result.changes > 0;
}

/**
 * Révoquer une session.
 */
export function revokeSession(id, reason = 'logout') {
    const result = db.prepare(`
        UPDATE sessions
        SET revoked_at = CURRENT_TIMESTAMP,
            revoke_reason = ?
        WHERE id = ?
          AND revoked_at IS NULL
    `).run(reason, id);

    return result.changes > 0;
}

/**
 * Révoquer toutes les sessions d'un utilisateur.
 */
export function revokeUserSessions(
    userId,
    reason = 'security'
) {
    const result = db.prepare(`
        UPDATE sessions
        SET revoked_at = CURRENT_TIMESTAMP,
            revoke_reason = ?
        WHERE user_id = ?
          AND revoked_at IS NULL
    `).run(reason, userId);

    return result.changes;
}

/**
 * Supprimer les sessions expirées.
 */
export function deleteExpiredSessions() {
    const result = db.prepare(`
        DELETE FROM sessions
        WHERE julianday(expires_at) <= julianday('now')
    `).run();

    return result.changes;
}
