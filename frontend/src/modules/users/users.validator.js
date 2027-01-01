
import {
    DEFAULT_ROLE,
    isValidRole
} from '../../constants/roles.js';

/**
 * Normaliser le nom.
 */
export function normalizeName(name) {
    if (typeof name !== 'string') {
        return '';
    }

    return name.trim().replace(/\s+/g, ' ');
}

/**
 * Normaliser l'identifiant.
 */
export function normalizeUsername(username) {
    if (typeof username !== 'string') {
        return '';
    }

    return username.trim().toLowerCase();
}

/**
 * Valider le nom complet.
 */
export function validateName(name) {
    const value = normalizeName(name);

    if (!value) {
        return {
            valid: false,
            message: 'Le nom complet est obligatoire.'
        };
    }

    if (value.length < 2 || value.length > 150) {
        return {
            valid: false,
            message:
                'Le nom doit contenir entre 2 et 150 caractères.'
        };
    }

    return {
        valid: true,
        value
    };
}

/**
 * Valider l'identifiant.
 */
export function validateUsername(username) {
    const value = normalizeUsername(username);

    if (!value) {
        return {
            valid: false,
            message: "L'identifiant est obligatoire."
        };
    }

    if (value.length < 3 || value.length > 50) {
        return {
            valid: false,
            message:
                "L'identifiant doit contenir entre 3 et 50 caractères."
        };
    }

    if (!/^[a-z0-9._-]+$/.test(value)) {
        return {
            valid: false,
            message:
                'Utilisez uniquement des lettres, chiffres, points, tirets et underscores.'
        };
    }

    return {
        valid: true,
        value
    };
}

/**
 * Valider le mot de passe.
 */
export function validatePassword(password) {
    if (
        typeof password !== 'string' ||
        password.length === 0
    ) {
        return {
            valid: false,
            message: 'Le mot de passe est obligatoire.'
        };
    }

    if (password.length < 8) {
        return {
            valid: false,
            message:
                'Le mot de passe doit contenir au moins 8 caractères.'
        };
    }

    const byteLength =
        new TextEncoder().encode(password).length;

    if (byteLength > 72) {
        return {
            valid: false,
            message:
                'Le mot de passe ne doit pas dépasser 72 octets.'
        };
    }

    return {
        valid: true,
        value: password
    };
}

/**
 * Valider la confirmation du mot de passe.
 */
export function validatePasswordConfirmation(
    password,
    confirmation
) {
    if (
        typeof confirmation !== 'string' ||
        confirmation.length === 0
    ) {
        return {
            valid: false,
            message: 'Confirmez le mot de passe.'
        };
    }

    if (password !== confirmation) {
        return {
            valid: false,
            message:
                'Les mots de passe ne correspondent pas.'
        };
    }

    return {
        valid: true
    };
}

/**
 * Valider le rôle.
 */
export function validateRole(role) {
    if (!isValidRole(role)) {
        return {
            valid: false,
            message: 'Veuillez sélectionner un rôle valide.'
        };
    }

    return {
        valid: true,
        value: role
    };
}

/**
 * Valider le statut.
 */
export function validateStatus(status) {
    if (typeof status !== 'boolean') {
        return {
            valid: false,
            message: 'Le statut est invalide.'
        };
    }

    return {
        valid: true,
        value: status
    };
}

/**
 * Construire le résultat d'une validation.
 */
function buildResult(errors, data) {
    if (Object.keys(errors).length > 0) {
        return {
            valid: false,
            message: 'Veuillez corriger les erreurs du formulaire.',
            errors
        };
    }

    return {
        valid: true,
        data,
        errors: {}
    };
}

/**
 * Valider les données communes.
 */
function validateProfile(form, errors) {
    const name = validateName(form.name);

    const username = validateUsername(
        form.username
    );

    const role = validateRole(form.role);

    if (!name.valid) {
        errors.name = name.message;
    }

    if (!username.valid) {
        errors.username = username.message;
    }

    if (!role.valid) {
        errors.role = role.message;
    }

    return {
        name: name.value,
        username: username.value,
        role: role.value
    };
}

/**
 * Valider le formulaire de création.
 */
export function validateCreateUser(form = {}) {
    form = form ?? {};

    const errors = {};

    const profile = validateProfile(
        {
            ...form,
            role: form.role ?? DEFAULT_ROLE
        },
        errors
    );

    const password = validatePassword(
        form.password
    );

    const confirmation =
        validatePasswordConfirmation(
            form.password,
            form.password_confirmation
        );

    const status = validateStatus(
        form.is_active ?? true
    );

    if (!password.valid) {
        errors.password = password.message;
    }

    if (!confirmation.valid) {
        errors.password_confirmation =
            confirmation.message;
    }

    if (!status.valid) {
        errors.is_active = status.message;
    }

    return buildResult(errors, {
        ...profile,
        password: password.value,
        is_active: status.value
    });
}

/**
 * Valider le formulaire de modification.
 */
export function validateUpdateUser(form = {}) {
    form = form ?? {};

    const errors = {};

    const profile = validateProfile(
        form,
        errors
    );

    return buildResult(
        errors,
        profile
    );
}

/**
 * Valider le formulaire de réinitialisation.
 */
export function validateResetPassword(form = {}) {
    form = form ?? {};

    const errors = {};

    const password = validatePassword(
        form.password
    );

    const confirmation =
        validatePasswordConfirmation(
            form.password,
            form.password_confirmation
        );

    if (!password.valid) {
        errors.password = password.message;
    }

    if (!confirmation.valid) {
        errors.password_confirmation =
            confirmation.message;
    }

    return buildResult(errors, {
        password: password.value,
        password_confirmation:
            form.password_confirmation
    });
}

/**
 * Valeurs initiales du formulaire de création.
 */
export function getInitialUserForm() {
    return {
        name: '',
        username: '',
        password: '',
        password_confirmation: '',
        role: DEFAULT_ROLE,
        is_active: true
    };
}

/**
 * Valeurs initiales du formulaire de modification.
 */
export function getEditUserForm(user) {
    return {
        name: user?.name ?? '',
        username: user?.username ?? '',
        role: user?.role ?? DEFAULT_ROLE
    };
}

/**
 * Valeurs initiales de réinitialisation.
 */
export function getInitialPasswordForm() {
    return {
        password: '',
        password_confirmation: ''
    };
}
