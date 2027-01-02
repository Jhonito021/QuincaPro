
import { randomUUID } from 'node:crypto';

import pool from '../../config/mysql.js';

import {
    PERMISSIONS,
    hasPermission
} from '../../constants/permissions.js';

import {
    findUserById
} from '../users/users.remote.repository.js';

import * as repository
    from './units.remote.repository.js';

import {
    validateUnitId,
    validateUnitFilters,
    validateCreateUnit,
    validateUpdateUnit,
    validateChangeStatus
} from './units.validator.js';

const WRITE_LOCK = 'quincapro_units_write';

function createError(status, message, errors) {
    const error = new Error(message);

    error.status = status;
    error.statusCode = status;

    if (errors) {
        error.errors = errors;
    }

    return error;
}

async function requirePermission(
    actor,
    permission,
    connection = pool,
    lockUser = false
) {
    if (!actor?.id) {
        throw createError(
            401,
            'Authentification requise.'
        );
    }

    let user;

    if (lockUser) {
        const [rows] = await connection.execute(`
            SELECT id, role, is_active
            FROM users
            WHERE id = ?
              AND deleted_at IS NULL
            FOR UPDATE
        `, [actor.id]);

        user = rows[0];
    } else {
        user = await findUserById(
            actor.id,
            connection
        );
    }

    if (!user) {
        throw createError(
            401,
            'Utilisateur introuvable.'
        );
    }

    if (!user.is_active) {
        throw createError(
            403,
            'Ce compte est désactivé.'
        );
    }

    if (!hasPermission(user.role, permission)) {
        throw createError(
            403,
            'Vous ne disposez pas des permissions nécessaires.'
        );
    }

    return user;
}

async function requireView(
    actor,
    connection = pool
) {
    return requirePermission(
        actor,
        PERMISSIONS.UNITS_VIEW,
        connection
    );
}

async function requireManage(
    actor,
    connection = pool,
    lockUser = false
) {
    return requirePermission(
        actor,
        PERMISSIONS.UNITS_MANAGE,
        connection,
        lockUser
    );
}

function validate(result) {
    if (!result.valid) {
        throw createError(
            422,
            result.message ||
                'Les données fournies sont invalides.',
            result.errors
        );
    }

    return result.data;
}

function normalizeId(id) {
    const result = validateUnitId(id);

    if (!result.valid) {
        throw createError(
            422,
            result.message
        );
    }

    return result.value;
}

async function requireUnit(
    id,
    connection = pool
) {
    const unit = await repository.findUnitById(
        id,
        connection
    );

    if (!unit) {
        throw createError(
            404,
            'Unité introuvable.'
        );
    }

    return unit;
}

async function lockUnit(id, connection) {
    const [rows] = await connection.execute(`
        SELECT id
        FROM units
        WHERE id = ?
          AND deleted_at IS NULL
        FOR UPDATE
    `, [id]);

    if (rows.length === 0) {
        throw createError(
            404,
            'Unité introuvable.'
        );
    }
}

async function ensureUniqueName(
    name,
    excludeId = null,
    connection = pool
) {
    const exists = await repository.unitNameExists(
        name,
        excludeId,
        connection
    );

    if (exists) {
        throw createError(
            409,
            'Une unité portant ce nom existe déjà.'
        );
    }
}

async function ensureUniqueSymbol(
    symbol,
    excludeId = null,
    connection = pool
) {
    const exists = await repository.unitSymbolExists(
        symbol,
        excludeId,
        connection
    );

    if (exists) {
        throw createError(
            409,
            'Une unité portant ce symbole existe déjà.'
        );
    }
}

async function withTransaction(callback) {
    const connection = await pool.getConnection();

    let locked = false;
    let transactionStarted = false;
    let reusable = true;

    try {
        const [rows] = await connection.execute(`
            SELECT GET_LOCK(?, 10) AS acquired
        `, [WRITE_LOCK]);

        locked = Number(rows[0].acquired) === 1;

        if (!locked) {
            throw createError(
                503,
                'Le service est temporairement occupé.'
            );
        }

        await connection.beginTransaction();

        transactionStarted = true;

        const result = await callback(connection);

        await connection.commit();

        transactionStarted = false;

        return result;

    } catch (error) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch {
                reusable = false;
            }
        }

        if (error.code === 'ER_DUP_ENTRY') {
            throw createError(
                409,
                'Ce nom ou ce symbole est déjà utilisé.'
            );
        }

        throw error;

    } finally {
        if (locked && reusable) {
            try {
                const [rows] =
                    await connection.execute(`
                        SELECT RELEASE_LOCK(?) AS released
                    `, [WRITE_LOCK]);

                if (Number(rows[0].released) !== 1) {
                    reusable = false;
                }
            } catch {
                reusable = false;
            }
        }

        if (reusable) {
            connection.release();
        } else {
            connection.destroy();
        }
    }
}

/**
 * Liste des unités.
 */
export async function getUnits(
    actor,
    query = {}
) {
    await requireView(actor);

    const filters = validate(
        validateUnitFilters(query)
    );

    return repository.findAllUnits(filters);
}

/**
 * Liste des unités actives.
 */
export async function getActiveUnits(actor) {
    await requireView(actor);

    return repository.findActiveUnits();
}

/**
 * Consultation d'une unité.
 */
export async function getUnit(actor, id) {
    await requireView(actor);

    return requireUnit(
        normalizeId(id)
    );
}

/**
 * Statistiques des unités.
 */
export async function getStats(actor) {
    await requireManage(actor);

    return repository.getUnitStats();
}

/**
 * Création d'une unité.
 */
export async function createUnit(
    actor,
    input = {}
) {
    await requireManage(actor);

    const data = validate(
        validateCreateUnit(input)
    );

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await ensureUniqueName(
            data.name,
            null,
            connection
        );

        await ensureUniqueSymbol(
            data.symbol,
            null,
            connection
        );

        return repository.createUnit({
            id: randomUUID(),
            ...data
        }, connection);
    });
}

/**
 * Modification d'une unité.
 */
export async function updateUnit(
    actor,
    id,
    input = {}
) {
    await requireManage(actor);

    const unitId = normalizeId(id);

    const data = validate(
        validateUpdateUnit(input)
    );

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await lockUnit(
            unitId,
            connection
        );

        if (
            Object.prototype.hasOwnProperty.call(
                data,
                'name'
            )
        ) {
            await ensureUniqueName(
                data.name,
                unitId,
                connection
            );
        }

        if (
            Object.prototype.hasOwnProperty.call(
                data,
                'symbol'
            )
        ) {
            await ensureUniqueSymbol(
                data.symbol,
                unitId,
                connection
            );
        }

        return repository.updateUnit(
            unitId,
            data,
            connection
        );
    });
}

/**
 * Activation ou désactivation.
 */
export async function changeStatus(
    actor,
    id,
    input = {}
) {
    await requireManage(actor);

    const unitId = normalizeId(id);

    const data = validate(
        validateChangeStatus(input)
    );

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await lockUnit(
            unitId,
            connection
        );

        const unit = await requireUnit(
            unitId,
            connection
        );

        if (unit.is_active === data.is_active) {
            return unit;
        }

        return repository.updateUnitStatus(
            unitId,
            data.is_active,
            connection
        );
    });
}


/**
 * Suppression logique d'une unité.
 *
 * Une unité utilisée par un produit
 * non supprimé ne peut pas être supprimée.
 */
export async function deleteUnit(actor, id) {
    await requireManage(actor);

    const unitId = normalizeId(id);

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await lockUnit(
            unitId,
            connection
        );

        const [products] = await connection.execute(`
            SELECT id
            FROM products
            WHERE unit_id = ?
              AND deleted_at IS NULL
            LIMIT 1
            FOR UPDATE
        `, [unitId]);

        if (products.length > 0) {
            throw createError(
                409,
                'Impossible de supprimer cette unité : elle est utilisée par un ou plusieurs produits.'
            );
        }

        await repository.softDeleteUnit(
            unitId,
            connection
        );

        return {
            success: true,
            message: 'Unité supprimée avec succès.'
        };
    });
}
