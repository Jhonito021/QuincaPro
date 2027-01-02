
import db from '../../config/sqlite.js';

import * as repository from './products.local.repository.js';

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

function requireActor(actor, adminOnly = false) {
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

    const user = db.prepare(`
        SELECT id, role, is_active
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
    `).get(actorId);

    if (!user || user.is_active !== 1) {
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

function requireCategory(id) {
    const category = db.prepare(`
        SELECT id, is_active
        FROM categories
        WHERE id = ?
          AND deleted_at IS NULL
    `).get(id);

    if (!category || category.is_active !== 1) {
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

function requireUnit(id) {
    const unit = db.prepare(`
        SELECT id, is_active
        FROM units
        WHERE id = ?
          AND deleted_at IS NULL
    `).get(id);

    if (!unit || unit.is_active !== 1) {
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

function requireProduct(id, options = {}) {
    validate(validateId(id));

    const product = repository.findProductById(
        id,
        options
    );

    if (!product) {
        throw createError(
            404,
            'Produit introuvable.'
        );
    }

    return product;
}

export function getProducts(actor, filters = {}) {
    const user = requireActor(actor);

    const validatedFilters = validate(
        validateProductFilters(filters)
    );

    return repository.findAllProducts(
        validatedFilters,
        getReadOptions(user)
    );
}

export function getActiveProducts(actor) {
    const user = requireActor(actor);

    return repository.findActiveProducts(
        getReadOptions(user)
    );
}

export function getProduct(actor, id) {
    const user = requireActor(actor);

    return requireProduct(
        id,
        getReadOptions(user)
    );
}

export function getStats(actor) {
    requireActor(actor, true);

    return repository.getProductStats();
}

export function createProduct(actor, input) {
    return db.transaction(() => {
        requireActor(actor, true);

        const data = validate(
            validateCreateProduct(input)
        );

        requireCategory(data.category_id);
        requireUnit(data.unit_id);

        const identity = createProductIdentity();

        if (
            repository.productReferenceExists(
                identity.reference
            )
        ) {
            throw createError(
                409,
                'Une référence identique existe déjà.'
            );
        }

        return repository.createProduct({
            ...data,
            ...identity
        });
    }).immediate();
}

export function updateProduct(actor, id, input) {
    return db.transaction(() => {
        requireActor(actor, true);

        const current = requireProduct(id, {
            includePurchasePrice: true
        });

        const data = validate(
            validateUpdateProduct(input)
        );

        if (
            Object.hasOwn(data, 'category_id') &&
            data.category_id !== current.category_id
        ) {
            requireCategory(data.category_id);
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

            requireUnit(data.unit_id);
        }

        return repository.updateProduct(
            id,
            data
        );
    }).immediate();
}

export function changeStatus(actor, id, input) {
    return db.transaction(() => {
        requireActor(actor, true);

        const current = requireProduct(id, {
            includePurchasePrice: true
        });

        const data = validate(
            validateProductStatus(input)
        );

        if (data.is_active) {
            requireCategory(current.category_id);
            requireUnit(current.unit_id);
        }

        if (current.is_active === data.is_active) {
            return current;
        }

        return repository.updateProductStatus(
            id,
            data.is_active
        );
    }).immediate();
}

export function deleteProduct(actor, id) {
    return db.transaction(() => {
        requireActor(actor, true);

        const product = requireProduct(id);

        if (product.stock_quantity !== '0.000') {
            throw createError(
                409,
                'Impossible de supprimer un produit ayant du stock.'
            );
        }

        const deleted = repository.softDeleteProduct(id);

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
    }).immediate();
}
