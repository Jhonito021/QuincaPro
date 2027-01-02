
import { randomUUID } from 'node:crypto';

import db from '../../config/sqlite.js';

import {
    PERMISSIONS,
    hasPermission
} from '../../constants/permissions.js';

import {
    findUserById
} from '../users/users.local.repository.js';

import * as repository
    from './categories.local.repository.js';

import {
    categoryHasProducts
} from '../products/products.local.repository.js';

import {
    validateCategoryId,
    validateCategoryFilters,
    validateCreateCategory,
    validateUpdateCategory,
    validateChangeStatus
} from './categories.validator.js';

function createError(status, message, errors) {
    const error = new Error(message);

    error.status = status;
    error.statusCode = status;

    if (errors) {
        error.errors = errors;
    }

    return error;
}

function requirePermission(actor, permission) {
    if (!actor?.id) {
        throw createError(
            401,
            'Authentification requise.'
        );
    }

    const user = findUserById(actor.id);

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

function requireView(actor) {
    return requirePermission(
        actor,
        PERMISSIONS.CATEGORIES_VIEW
    );
}

function requireManage(actor) {
    return requirePermission(
        actor,
        PERMISSIONS.CATEGORIES_MANAGE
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

function requireCategory(id) {
    const category = repository.findCategoryById(id);

    if (!category) {
        throw createError(
            404,
            'Catégorie introuvable.'
        );
    }

    return category;
}

function ensureUniqueName(
    name,
    excludeId = null
) {
    if (
        repository.categoryNameExists(
            name,
            excludeId
        )
    ) {
        throw createError(
            409,
            'Une catégorie portant ce nom existe déjà.'
        );
    }
}

function withTransaction(callback) {
    try {
        return db.transaction(callback).immediate();
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            throw createError(
                409,
                'Une catégorie portant ce nom existe déjà.'
            );
        }

        throw error;
    }
}

/**
 * Liste des catégories.
 */
export function getCategories(actor, query = {}) {
    requireView(actor);

    const filters = validate(
        validateCategoryFilters(query)
    );

    return repository.findAllCategories(filters);
}

/**
 * Liste des catégories actives.
 */
export function getActiveCategories(actor) {
    requireView(actor);

    return repository.findActiveCategories();
}

/**
 * Consultation d'une catégorie.
 */
export function getCategory(actor, id) {
    requireView(actor);

    return requireCategory(
        normalizeId(id)
    );
}

/**
 * Statistiques des catégories.
 */
export function getStats(actor) {
    requireManage(actor);

    return repository.getCategoryStats();
}

/**
 * Création d'une catégorie.
 */
export function createCategory(actor, input = {}) {
    requireManage(actor);

    const data = validate(
        validateCreateCategory(input)
    );

    return withTransaction(() => {
        requireManage(actor);

        ensureUniqueName(data.name);

        return repository.createCategory({
            id: randomUUID(),
            ...data
        });
    });
}

/**
 * Modification d'une catégorie.
 */
export function updateCategory(
    actor,
    id,
    input = {}
) {
    requireManage(actor);

    const categoryId = normalizeId(id);

    const data = validate(
        validateUpdateCategory(input)
    );

    return withTransaction(() => {
        requireManage(actor);

        requireCategory(categoryId);

        if (
            Object.prototype.hasOwnProperty.call(
                data,
                'name'
            )
        ) {
            ensureUniqueName(
                data.name,
                categoryId
            );
        }

        return repository.updateCategory(
            categoryId,
            data
        );
    });
}

/**
 * Activation ou désactivation.
 */
export function changeStatus(
    actor,
    id,
    input = {}
) {
    requireManage(actor);

    const categoryId = normalizeId(id);

    const data = validate(
        validateChangeStatus(input)
    );

    return withTransaction(() => {
        requireManage(actor);

        const category = requireCategory(
            categoryId
        );

        if (
            category.is_active === data.is_active
        ) {
            return category;
        }

        return repository.updateCategoryStatus(
            categoryId,
            data.is_active
        );
    });
}


/**
 * Suppression logique d'une catégorie.
 *
 * Une catégorie utilisée par un produit
 * non supprimé ne peut pas être supprimée.
 */
export function deleteCategory(actor, id) {
    requireManage(actor);

    const categoryId = normalizeId(id);

    return withTransaction(() => {
        requireManage(actor);

        requireCategory(categoryId);

        if (categoryHasProducts(categoryId)) {
            throw createError(
                409,
                'Impossible de supprimer cette catégorie : elle est utilisée par un ou plusieurs produits.'
            );
        }

        repository.softDeleteCategory(
            categoryId
        );

        return {
            success: true,
            message: 'Catégorie supprimée avec succès.'
        };
    });
}

