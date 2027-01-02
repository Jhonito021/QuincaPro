
export const CATEGORY_LIMITS = Object.freeze({
    NAME_MIN: 2,
    NAME_MAX: 100,
    DESCRIPTION_MAX: 500
});

// Compter les caractères Unicode
function characterLength(value) {
    return Array.from(value).length;
}

// Normaliser le nom
export function normalizeName(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ');
}

// Normaliser la description
export function normalizeDescription(value) {
    if (typeof value !== 'string') {
        return null;
    }

    const normalized = value
        .normalize('NFC')
        .trim();

    return normalized || null;
}

// Valider le nom
export function validateName(value) {
    if (typeof value !== 'string') {
        return {
            valid: false,
            message: 'Le nom est obligatoire.'
        };
    }

    const name = normalizeName(value);

    if (
        characterLength(name) <
        CATEGORY_LIMITS.NAME_MIN
    ) {
        return {
            valid: false,
            message: 'Le nom doit contenir au moins 2 caractères.'
        };
    }

    if (
        characterLength(name) >
        CATEGORY_LIMITS.NAME_MAX
    ) {
        return {
            valid: false,
            message: 'Le nom ne doit pas dépasser 100 caractères.'
        };
    }

    if (/[\u0000-\u001F\u007F-\u009F]/u.test(name)) {
        return {
            valid: false,
            message: 'Le nom contient des caractères invalides.'
        };
    }

    return {
        valid: true,
        value: name
    };
}

// Valider la description
export function validateDescription(value) {
    if (value === null || value === undefined) {
        return {
            valid: true,
            value: null
        };
    }

    if (typeof value !== 'string') {
        return {
            valid: false,
            message: 'La description doit être un texte.'
        };
    }

    const description = normalizeDescription(value);

    if (
        description &&
        characterLength(description) >
        CATEGORY_LIMITS.DESCRIPTION_MAX
    ) {
        return {
            valid: false,
            message: 'La description ne doit pas dépasser 500 caractères.'
        };
    }

    if (
        description &&
        /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u
            .test(description)
    ) {
        return {
            valid: false,
            message: 'La description contient des caractères invalides.'
        };
    }

    return {
        valid: true,
        value: description
    };
}

// Valider le statut
export function validateStatus(value) {
    if (typeof value !== 'boolean') {
        return {
            valid: false,
            message: 'Le statut est invalide.'
        };
    }

    return {
        valid: true,
        value
    };
}

// Valider le formulaire de création
export function validateCreateCategory(input = {}) {
    const errors = {};

    const nameResult = validateName(input?.name);

    const descriptionResult =
        validateDescription(input?.description);

    const statusResult = validateStatus(
        input?.is_active === undefined
            ? true
            : input.is_active
    );

    if (!nameResult.valid) {
        errors.name = nameResult.message;
    }

    if (!descriptionResult.valid) {
        errors.description = descriptionResult.message;
    }

    if (!statusResult.valid) {
        errors.is_active = statusResult.message;
    }

    if (Object.keys(errors).length > 0) {
        return {
            valid: false,
            message: 'Veuillez corriger les erreurs du formulaire.',
            errors
        };
    }

    return {
        valid: true,
        errors: {},
        data: {
            name: nameResult.value,
            description: descriptionResult.value,
            is_active: statusResult.value
        }
    };
}

// Valider le formulaire de modification
export function validateUpdateCategory(input = {}) {
    const errors = {};

    const nameResult = validateName(input?.name);

    const descriptionResult =
        validateDescription(input?.description);

    if (!nameResult.valid) {
        errors.name = nameResult.message;
    }

    if (!descriptionResult.valid) {
        errors.description = descriptionResult.message;
    }

    if (Object.keys(errors).length > 0) {
        return {
            valid: false,
            message: 'Veuillez corriger les erreurs du formulaire.',
            errors
        };
    }

    return {
        valid: true,
        errors: {},
        data: {
            name: nameResult.value,
            description: descriptionResult.value
        }
    };
}

// Formulaire initial
export function getInitialCategoryForm() {
    return {
        name: '',
        description: '',
        is_active: true
    };
}

// Formulaire de modification
export function getEditCategoryForm(category) {
    return {
        name: category?.name ?? '',
        description: category?.description ?? '',
        is_active: category?.is_active === true
    };
}
