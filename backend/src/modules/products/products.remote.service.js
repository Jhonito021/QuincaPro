
import pool from '../../config/mysql.js';

import * as repository from './products.remote.repository.js';

import {
    validateId,
    validateCreateProduct,
    validateUpdateProduct,
    validateProductStatus,
    validateProductFilters
} from './products.validator.js';

import {
    createProductIdentity
} from './products.reference.js';

const LOCK_NAME = 'quincapro_products_write';

function createError(status, message, errors = undefined) {
    const error = new Error(message);

    error.status = status;
    error.statusCode = status;

    if (errors !== undefined) {
        error.errors = errors;
    }

    return error;
}

function validate(result) {
    if (!result.valid) {
        throw createError(
            422,
            result.message || 'Données invalides.',
            result.errors
        );
    }

    return result.data ?? result.value;
}

async function withWriteTransaction(callback) {
    const connection = await pool.getConnection();

    let locked = false;
    let transaction = false;
    let reusable = true;

    try {
        const [rows] = await connection.execute(
            'SELECT GET_LOCK(?, 10) AS acquired',
            [LOCK_NAME]
        );

        locked = Number(rows[0].acquired) === 1;

        if (!locked) {
            throw createError(
                503,
                'Service temporairement occupé.'
            );
        }

        await connection.beginTransaction();
        transaction = true;

        const result = await callback(connection);

        await connection.commit();
        transaction = false;

        return result;
    } catch (error) {
        if (transaction) {
            try {
                await connection.rollback();
            } catch {
                reusable = false;
            }
        }

        throw error;
    } finally {
        if (locked && reusable) {
            try {
                const [rows] = await connection.execute(
                    'SELECT RELEASE_LOCK(?) AS released',
                    [LOCK_NAME]
                );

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

async function requireActor(
    actor,
    adminOnly = false,
    connection = pool,
    lock = false
) {
    const actorId =
        typeof actor === 'string'
            ? actor
            : actor?.id;

    if (!validateId(actorId).valid) {
        throw createError(
            401,
            'Authentification requise.'
        );
    }

    const [rows] = await connection.execute(`
        SELECT id, role, is_active
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
        ${lock ? 'FOR UPDATE' : ''}
    `, [actorId]);

    const user = rows[0];

    if (!user || Number(user.is_active) !== 1) {
        throw createError(
            401,
            'Compte indisponible.'
        );
    }

    if (!['admin', 'cashier'].includes(user.role)) {
        throw createError(
            403,
            'Accès non autorisé.'
        );
    }

    if (adminOnly && user.role !== 'admin') {
        throw createError(
            403,
            'Cette opération est réservée aux administrateurs.'
        );
    }

    return user;
}

function getReadOptions(user) {
    return {
        includePurchasePrice: user.role === 'admin'
    };
}

async function requireCategory(id, connection) {
    const [rows] = await connection.execute(`
        SELECT id, is_active
        FROM categories
        WHERE id = ?
          AND deleted_at IS NULL
        FOR UPDATE
    `, [id]);

    const category = rows[0];

    if (!category || Number(category.is_active) !== 1) {
        throw createError(
            422,
            'La catégorie doit exister et être active.',
            {
                category_id: 'Catégorie indisponible.'
            }
        );
    }

    return category;
}

async function requireUnit(id, connection) {
    const [rows] = await connection.execute(`
        SELECT id, is_active
        FROM units
        WHERE id = ?
          AND deleted_at IS NULL
        FOR UPDATE
    `, [id]);

    const unit = rows[0];

    if (!unit || Number(unit.is_active) !== 1) {
        throw createError(
            422,
            "L'unité de mesure doit exister et être active.",
            {
                unit_id: 'Unité indisponible.'
            }
        );
    }

    return unit;
}

async function requireProduct(
    id,
    options = {},
    connection = pool,
    lock = false
) {
    validate(validateId(id));

    if (lock) {
        const [rows] = await connection.execute(`
            SELECT id
            FROM products
            WHERE id = ?
              AND deleted_at IS NULL
            FOR UPDATE
        `, [id]);

        if (rows.length === 0) {
            throw createError(
                404,
                'Produit introuvable.'
            );
        }
    }

    const product = await repository.findProductById(
        id,
        options,
        connection
    );

    if (!product) {
        throw createError(
            404,
            'Produit introuvable.'
        );
    }

    return product;
}

export async function getProducts(actor, filters = {}) {
    const user = await requireActor(actor);

    const validatedFilters = validate(
        validateProductFilters(filters)
    );

    return repository.findAllProducts(
        validatedFilters,
        getReadOptions(user)
    );
}

export async function getActiveProducts(actor) {
    const user = await requireActor(actor);

    return repository.findActiveProducts(
        getReadOptions(user)
    );
}

export async function getProduct(actor, id) {
    const user = await requireActor(actor);

    return requireProduct(
        id,
        getReadOptions(user)
    );
}

export async function getStats(actor) {
    await requireActor(actor, true);

    return repository.getProductStats();
}

export async function createProduct(actor, input) {
    return withWriteTransaction(async connection => {
        await requireActor(
            actor,
            true,
            connection,
            true
        );

        const data = validate(
            validateCreateProduct(input)
        );

        await requireCategory(
            data.category_id,
            connection
        );

        await requireUnit(
            data.unit_id,
            connection
        );

        const identity = createProductIdentity();

        if (
            await repository.productReferenceExists(
                identity.reference,
                connection
            )
        ) {
            throw createError(
                409,
                'Une référence identique existe déjà.'
            );
        }

        return repository.createProduct(
            {
                ...data,
                ...identity
            },
            connection
        );
    });
}

export async function updateProduct(actor, id, input) {
    return withWriteTransaction(async connection => {
        await requireActor(
            actor,
            true,
            connection,
            true
        );

        const current = await requireProduct(
            id,
            { includePurchasePrice: true },
            connection,
            true
        );

        const data = validate(
            validateUpdateProduct(input)
        );

        if (
            Object.hasOwn(data, 'category_id') &&
            data.category_id !== current.category_id
        ) {
            await requireCategory(
                data.category_id,
                connection
            );
        }

        if (
            Object.hasOwn(data, 'unit_id') &&
            data.unit_id !== current.unit_id
        ) {
            if (current.stock_quantity !== '0.000') {
                throw createError(
                    409,
                    "Impossible de modifier l'unité d'un produit ayant du stock."
                );
            }

            await requireUnit(
                data.unit_id,
                connection
            );
        }

        return repository.updateProduct(
            id,
            data,
            connection
        );
    });
}

export async function changeStatus(actor, id, input) {
    return withWriteTransaction(async connection => {
        await requireActor(
            actor,
            true,
            connection,
            true
        );

        const current = await requireProduct(
            id,
            { includePurchasePrice: true },
            connection,
            true
        );

        const data = validate(
            validateProductStatus(input)
        );

        if (data.is_active) {
            await requireCategory(
                current.category_id,
                connection
            );

            await requireUnit(
                current.unit_id,
                connection
            );
        }

        if (current.is_active === data.is_active) {
            return current;
        }

        return repository.updateProductStatus(
            id,
            data.is_active,
            connection
        );
    });
}

export async function deleteProduct(actor, id) {
    return withWriteTransaction(async connection => {
        await requireActor(
            actor,
            true,
            connection,
            true
        );

        const product = await requireProduct(
            id,
            {},
            connection,
            true
        );

        if (product.stock_quantity !== '0.000') {
            throw createError(
                409,
                'Impossible de supprimer un produit ayant du stock.'
            );
        }

        const deleted = await repository.softDeleteProduct(
            id,
            connection
        );

        if (!deleted) {
            throw createError(
                409,
                'La suppression du produit a échoué.'
            );
        }

        return {
            id,
            deleted: true
        };
    });
}
