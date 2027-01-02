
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
    from './units.local.repository.js';

import {
    unitHasProducts
} from '../products/products.local.repository.js';

import {
    validateUnitId,
    validateUnitFilters,
    validateCreateUnit,
    validateUpdateUnit,
    validateChangeStatus
} from './units.validator.js';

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
        PERMISSIONS.UNITS_VIEW
    );
}

function requireManage(actor) {
    return requirePermission(
        actor,
        PERMISSIONS.UNITS_MANAGE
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

function requireUnit(id) {
    const unit = repository.findUnitById(id);

    if (!unit) {
        throw createError(
            404,
            'Unité introuvable.'
        );
    }

    return unit;
}

function ensureUniqueName(
    name,
    excludeId = null
) {
    if (
        repository.unitNameExists(
            name,
            excludeId
        )
    ) {
        throw createError(
            409,
            'Une unité portant ce nom existe déjà.'
        );
    }
}

function ensureUniqueSymbol(
    symbol,
    excludeId = null
) {
    if (
        repository.unitSymbolExists(
            symbol,
            excludeId
        )
    ) {
        throw createError(
            409,
            'Une unité portant ce symbole existe déjà.'
        );
    }
}

function withTransaction(callback) {
    try {
        return db.transaction(callback).immediate();
    } catch (error) {
        if (
            error.code === 'SQLITE_CONSTRAINT_UNIQUE'
        ) {
            throw createError(
                409,
                'Ce nom ou ce symbole est déjà utilisé.'
            );
        }

        throw error;
    }
}

/**
 * Liste des unités.
 */
export function getUnits(actor, query = {}) {
    requireView(actor);

    const filters = validate(
        validateUnitFilters(query)
    );

    return repository.findAllUnits(filters);
}

/**
 * Liste des unités actives.
 */
export function getActiveUnits(actor) {
    requireView(actor);

    return repository.findActiveUnits();
}

/**
 * Consultation d'une unité.
 */
export function getUnit(actor, id) {
    requireView(actor);

    return requireUnit(
        normalizeId(id)
    );
}

/**
 * Statistiques des unités.
 */
export function getStats(actor) {
    requireManage(actor);

    return repository.getUnitStats();
}

/**
 * Création d'une unité.
 */
export function createUnit(actor, input = {}) {
    requireManage(actor);

    const data = validate(
        validateCreateUnit(input)
    );

    return withTransaction(() => {
        requireManage(actor);

        ensureUniqueName(data.name);
        ensureUniqueSymbol(data.symbol);

        return repository.createUnit({
            id: randomUUID(),
            ...data
        });
    });
}

/**
 * Modification d'une unité.
 */
export function updateUnit(
    actor,
    id,
    input = {}
) {
    requireManage(actor);

    const unitId = normalizeId(id);

    const data = validate(
        validateUpdateUnit(input)
    );

    return withTransaction(() => {
        requireManage(actor);

        requireUnit(unitId);

        if (
            Object.prototype.hasOwnProperty.call(
                data,
                'name'
            )
        ) {
            ensureUniqueName(
                data.name,
                unitId
            );
        }

        if (
            Object.prototype.hasOwnProperty.call(
                data,
                'symbol'
            )
        ) {
            ensureUniqueSymbol(
                data.symbol,
                unitId
            );
        }

        return repository.updateUnit(
            unitId,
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

    const unitId = normalizeId(id);

    const data = validate(
        validateChangeStatus(input)
    );

    return withTransaction(() => {
        requireManage(actor);

        const unit = requireUnit(unitId);

        if (unit.is_active === data.is_active) {
            return unit;
        }

        return repository.updateUnitStatus(
            unitId,
            data.is_active
        );
    });
}


/**
 * Suppression logique d'une unité.
 *
 * Une unité utilisée par un produit
 * non supprimé ne peut pas être supprimée.
 */
export function deleteUnit(actor, id) {
    requireManage(actor);

    const unitId = normalizeId(id);

    return withTransaction(() => {
        requireManage(actor);

        requireUnit(unitId);

        if (unitHasProducts(unitId)) {
            throw createError(
                409,
                'Impossible de supprimer cette unité : elle est utilisée par un ou plusieurs produits.'
            );
        }

        repository.softDeleteUnit(unitId);

        return {
            success: true,
            message: 'Unité supprimée avec succès.'
        };
    });
}
