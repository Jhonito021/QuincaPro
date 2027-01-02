
import {
    DEFAULT_ROLE,
    isValidRole
} from '../../constants/roles.js';

import {
    validateUsername,
    validatePassword
} from '../auth/auth.validator.js';

/**
 * Construire une réponse de validation invalide.
 */
function invalid(errors) {
    return {
        valid: false,
        message: 'Les données fournies sont invalides.',
        errors
    };
}

/**
 * Vérifier si les données sont un objet.
 */
function isObject(data) {
    return (
        data !== null &&
        typeof data === 'object' &&
        !Array.isArray(data)
    );
}

/**
 * Normaliser le nom complet.
 */
export function normalizeName(name) {
    if (typeof name !== 'string') {
        return '';
    }

    return name.trim().replace(/\s+/g, ' ');
}

/**
 * Valider le nom complet.
 */
export function validateName(name) {
    const normalized = normalizeName(name);

    if (normalized.length < 2) {
        return {
            valid: false,
            message: 'Le nom doit contenir au moins 2 caractères.'
        };
    }

    if (normalized.length > 150) {
        return {
            valid: false,
            message: 'Le nom ne doit pas dépasser 150 caractères.'
        };
    }

    return {
        valid: true,
        value: normalized
    };
}

/**
 * Valider le rôle.
 */
export function validateRole(role) {
    if (!isValidRole(role)) {
        return {
            valid: false,
            message: 'Le rôle sélectionné est invalide.'
        };
    }

    return {
        valid: true,
        value: role
    };
}

/**
 * Valider le statut du compte.
 */
export function validateStatus(status) {
    if (typeof status !== 'boolean') {
        return {
            valid: false,
            message: 'Le statut doit être un booléen.'
        };
    }

    return {
        valid: true,
        value: status
    };
}

/**
 * Valider la création d'un utilisateur.
 */
export function validateCreateUser(data = {}) {
    if (!isObject(data)) {
        return invalid({
            body: 'Les données sont invalides.'
        });
    }

    const errors = {};

    const name = validateName(data.name);

    const username = validateUsername(
        data.username
    );

    const password = validatePassword(
        data.password
    );

    const role = validateRole(
        data.role === undefined
            ? DEFAULT_ROLE
            : data.role
    );

    const status = validateStatus(
        data.is_active === undefined
            ? true
            : data.is_active
    );

    if (!name.valid) {
        errors.name = name.message;
    }

    if (!username.valid) {
        errors.username = username.message;
    }

    if (!password.valid) {
        errors.password = password.message;
    }

    if (!role.valid) {
        errors.role = role.message;
    }

    if (!status.valid) {
        errors.is_active = status.message;
    }

    if (Object.keys(errors).length > 0) {
        return invalid(errors);
    }

    return {
        valid: true,

        data: {
            name: name.value,
            username: username.value,
            password: data.password,
            role: role.value,
            is_active: status.value
        }
    };
}

/**
 * Valider la modification d'un utilisateur.
 *
 * Le mot de passe et le statut sont gérés
 * séparément pour sécuriser les opérations.
 */
export function validateUpdateUser(data = {}) {
    if (!isObject(data)) {
        return invalid({
            body: 'Les données sont invalides.'
        });
    }

    const errors = {};

    const result = {};

    const allowedFields = [
        'name',
        'username',
        'role'
    ];

    for (const field of Object.keys(data)) {
        if (!allowedFields.includes(field)) {
            errors[field] =
                'Ce champ ne peut pas être modifié ici.';
        }
    }

    if (Object.hasOwn(data, 'name')) {
        const name = validateName(data.name);

        if (!name.valid) {
            errors.name = name.message;
        } else {
            result.name = name.value;
        }
    }

    if (Object.hasOwn(data, 'username')) {
        const username = validateUsername(
            data.username
        );

        if (!username.valid) {
            errors.username = username.message;
        } else {
            result.username = username.value;
        }
    }

    if (Object.hasOwn(data, 'role')) {
        const role = validateRole(data.role);

        if (!role.valid) {
            errors.role = role.message;
        } else {
            result.role = role.value;
        }
    }

    if (Object.keys(errors).length > 0) {
        return invalid(errors);
    }

    if (Object.keys(result).length === 0) {
        return invalid({
            body: 'Aucune modification fournie.'
        });
    }

    return {
        valid: true,
        data: result
    };
}

/**
 * Valider l'activation ou la désactivation.
 */
export function validateChangeStatus(data = {}) {
    if (!isObject(data)) {
        return invalid({
            body: 'Les données sont invalides.'
        });
    }

    const status = validateStatus(
        data.is_active
    );

    if (!status.valid) {
        return invalid({
            is_active: status.message
        });
    }

    return {
        valid: true,

        data: {
            is_active: status.value
        }
    };
}

/**
 * Valider la réinitialisation du mot de passe.
 */
export function validateResetPassword(data = {}) {
    if (!isObject(data)) {
        return invalid({
            body: 'Les données sont invalides.'
        });
    }

    const password = validatePassword(
        data.password
    );

    if (!password.valid) {
        return invalid({
            password: password.message
        });
    }

    if (data.password !== data.password_confirmation) {
        return invalid({
            password_confirmation:
                'Les mots de passe ne correspondent pas.'
        });
    }

    return {
        valid: true,

        data: {
            password: data.password
        }
    };
}

/**
 * Valider un identifiant utilisateur UUID.
 */
export function validateUserId(id) {
    const pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        typeof id !== 'string' ||
        !pattern.test(id)
    ) {
        return {
            valid: false,
            message: 'Identifiant utilisateur invalide.'
        };
    }

    return {
        valid: true,
        value: id.toLowerCase()
    };
}

/**
 * Valider les filtres et la pagination.
 */
export function validateUserFilters(query = {}) {
    if (!isObject(query)) {
        return invalid({
            query: 'Les filtres sont invalides.'
        });
    }

    const errors = {};

    const page = Number(query.page ?? 1);

    const limit = Number(query.limit ?? 20);

    const search =
        typeof query.search === 'string'
            ? query.search.trim()
            : '';

    const role = query.role ?? '';

    const status = query.status ?? 'all';

    if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > 1000000
    ) {
        errors.page = 'Numéro de page invalide.';
    }

    if (
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        errors.limit =
            'La limite doit être comprise entre 1 et 100.';
    }

    if (
        query.search !== undefined &&
        typeof query.search !== 'string'
    ) {
        errors.search = 'Recherche invalide.';
    }

    if (search.length > 150) {
        errors.search = 'Recherche trop longue.';
    }

    if (role !== '' && !isValidRole(role)) {
        errors.role = 'Rôle invalide.';
    }

    if (
        !['all', 'active', 'inactive'].includes(status)
    ) {
        errors.status = 'Statut invalide.';
    }

    if (Object.keys(errors).length > 0) {
        return invalid(errors);
    }

    return {
        valid: true,

        data: {
            page,
            limit,
            offset: (page - 1) * limit,
            search,
            role,
            status
        }
    };
}
