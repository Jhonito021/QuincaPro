
export const UNIT_LIMITS = Object.freeze({
    NAME_MIN: 2,
    NAME_MAX: 100,
    SYMBOL_MIN: 1,
    SYMBOL_MAX: 20
});

function characterLength(value) {
    return Array.from(value).length;
}

export function normalizeName(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ');
}

export function normalizeSymbol(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value.normalize('NFC').trim();
}

export function validateName(value) {
    const name = normalizeName(value);

    if (characterLength(name) < UNIT_LIMITS.NAME_MIN) {
        return {
            valid: false,
            message: 'Le nom doit contenir au moins 2 caractères.'
        };
    }

    if (characterLength(name) > UNIT_LIMITS.NAME_MAX) {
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

export function validateSymbol(value) {
    const symbol = normalizeSymbol(value);

    if (characterLength(symbol) < UNIT_LIMITS.SYMBOL_MIN) {
        return {
            valid: false,
            message: 'Le symbole est obligatoire.'
        };
    }

    if (characterLength(symbol) > UNIT_LIMITS.SYMBOL_MAX) {
        return {
            valid: false,
            message: 'Le symbole ne doit pas dépasser 20 caractères.'
        };
    }

    if (/[\s\u0000-\u001F\u007F-\u009F]/u.test(symbol)) {
        return {
            valid: false,
            message: 'Le symbole ne doit contenir aucun espace ni caractère de contrôle.'
        };
    }

    return {
        valid: true,
        value: symbol
    };
}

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

export function validateCreateUnit(input = {}) {
    const errors = {};

    const nameResult = validateName(input?.name);
    const symbolResult = validateSymbol(input?.symbol);

    const statusResult = validateStatus(
        input?.is_active === undefined
            ? true
            : input.is_active
    );

    if (!nameResult.valid) {
        errors.name = nameResult.message;
    }

    if (!symbolResult.valid) {
        errors.symbol = symbolResult.message;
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
            symbol: symbolResult.value,
            is_active: statusResult.value
        }
    };
}

export function validateUpdateUnit(input = {}) {
    const errors = {};

    const nameResult = validateName(input?.name);
    const symbolResult = validateSymbol(input?.symbol);

    if (!nameResult.valid) {
        errors.name = nameResult.message;
    }

    if (!symbolResult.valid) {
        errors.symbol = symbolResult.message;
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
            symbol: symbolResult.value
        }
    };
}

export function getInitialUnitForm() {
    return {
        name: '',
        symbol: '',
        is_active: true
    };
}

export function getEditUnitForm(unit) {
    return {
        name: unit?.name ?? '',
        symbol: unit?.symbol ?? '',
        is_active: unit?.is_active === true
    };
}
