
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
    from './categories.remote.repository.js';

import {
    validateCategoryId,
    validateCategoryFilters,
    validateCreateCategory,
    validateUpdateCategory,
    validateChangeStatus
} from './categories.validator.js';

const WRITE_LOCK = 'quincapro_categories_write';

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
        PERMISSIONS.CATEGORIES_VIEW,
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
        PERMISSIONS.CATEGORIES_MANAGE,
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
    const result = validateCategoryId(id);

    if (!result.valid) {
        throw createError(
            422,
            result.message
        );
    }

    return result.value;
}

async function requireCategory(
    id,
    connection = pool
) {
    const category =
        await repository.findCategoryById(
            id,
            connection
        );

    if (!category) {
        throw createError(
            404,
            'Catégorie introuvable.'
        );
    }

    return category;
}

async function lockCategory(
    id,
    connection
) {
    const [rows] = await connection.execute(`
        SELECT id
        FROM categories
        WHERE id = ?
          AND deleted_at IS NULL
        FOR UPDATE
    `, [id]);

    if (rows.length === 0) {
        throw createError(
            404,
            'Catégorie introuvable.'
        );
    }
}

async function ensureUniqueName(
    name,
    excludeId = null,
    connection = pool
) {
    const exists =
        await repository.categoryNameExists(
            name,
            excludeId,
            connection
        );

    if (exists) {
        throw createError(
            409,
            'Une catégorie portant ce nom existe déjà.'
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
                'Une catégorie portant ce nom existe déjà.'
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
 * Liste des catégories.
 */
export async function getCategories(
    actor,
    query = {}
) {
    await requireView(actor);

    const filters = validate(
        validateCategoryFilters(query)
    );

    return repository.findAllCategories(filters);
}

/**
 * Liste des catégories actives.
 */
export async function getActiveCategories(actor) {
    await requireView(actor);

    return repository.findActiveCategories();
}

/**
 * Consultation d'une catégorie.
 */
export async function getCategory(actor, id) {
    await requireView(actor);

    return requireCategory(
        normalizeId(id)
    );
}

/**
 * Statistiques.
 */
export async function getStats(actor) {
    await requireManage(actor);

    return repository.getCategoryStats();
}

/**
 * Création d'une catégorie.
 */
export async function createCategory(
    actor,
    input = {}
) {
    await requireManage(actor);

    const data = validate(
        validateCreateCategory(input)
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

        return repository.createCategory({
            id: randomUUID(),
            ...data
        }, connection);
    });
}

/**
 * Modification d'une catégorie.
 */
export async function updateCategory(
    actor,
    id,
    input = {}
) {
    await requireManage(actor);

    const categoryId = normalizeId(id);

    const data = validate(
        validateUpdateCategory(input)
    );

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await lockCategory(
            categoryId,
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
                categoryId,
                connection
            );
        }

        return repository.updateCategory(
            categoryId,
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

    const categoryId = normalizeId(id);

    const data = validate(
        validateChangeStatus(input)
    );

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await lockCategory(
            categoryId,
            connection
        );

        const category = await requireCategory(
            categoryId,
            connection
        );

        if (
            category.is_active === data.is_active
        ) {
            return category;
        }

        return repository.updateCategoryStatus(
            categoryId,
            data.is_active,
            connection
        );
    });
}


/**
 * Suppression logique d'une catégorie.
 *
 * Vérification des produits associés
 * dans la même transaction.
 */
export async function deleteCategory(actor, id) {
    await requireManage(actor);

    const categoryId = normalizeId(id);

    return withTransaction(async connection => {
        await requireManage(
            actor,
            connection,
            true
        );

        await lockCategory(
            categoryId,
            connection
        );

        const [products] = await connection.execute(`
            SELECT id
            FROM products
            WHERE category_id = ?
              AND deleted_at IS NULL
            LIMIT 1
            FOR UPDATE
        `, [categoryId]);

        if (products.length > 0) {
            throw createError(
                409,
                'Impossible de supprimer cette catégorie : elle est utilisée par un ou plusieurs produits.'
            );
        }

        await repository.softDeleteCategory(
            categoryId,
            connection
        );

        return {
            success: true,
            message: 'Catégorie supprimée avec succès.'
        };
    });
}
