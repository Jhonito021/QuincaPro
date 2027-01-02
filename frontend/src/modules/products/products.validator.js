
export const PRODUCT_LIMITS = Object.freeze({
    NAME_MIN: 2,
    NAME_MAX: 150,
    PRICE_DECIMALS: 2,
    QUANTITY_DECIMALS: 3,
    SCALED_MAX: 999999999999999,
    SEARCH_MAX: 150
});

export function normalizeName(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ');
}

export function validateName(value) {
    const name = normalizeName(value);
    const length = Array.from(name).length;

    if (length < PRODUCT_LIMITS.NAME_MIN) {
        return {
            valid: false,
            message: 'La désignation doit contenir au moins 2 caractères.'
        };
    }

    if (length > PRODUCT_LIMITS.NAME_MAX) {
        return {
            valid: false,
            message: 'La désignation ne doit pas dépasser 150 caractères.'
        };
    }

    if (/[\u0000-\u001F\u007F-\u009F]/u.test(name)) {
        return {
            valid: false,
            message: 'La désignation contient des caractères invalides.'
        };
    }

    return {
        valid: true,
        value: name
    };
}

export function validateId(value) {
    const pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    if (
        typeof value !== 'string' ||
        !pattern.test(value)
    ) {
        return {
            valid: false,
            message: 'Veuillez sélectionner une valeur valide.'
        };
    }

    return {
        valid: true,
        value
    };
}

function validateDecimal(value, decimals) {
    if (
        typeof value !== 'string' &&
        typeof value !== 'number'
    ) {
        return {
            valid: false,
            message: 'Veuillez saisir une valeur numérique.'
        };
    }

    const raw = String(value).trim();

    const pattern = new RegExp(
        `^\\d+(?:\\.\\d{1,${decimals}})?$`
    );

    if (
        raw.length > 32 ||
        !pattern.test(raw)
    ) {
        return {
            valid: false,
            message: `Saisissez une valeur positive ou nulle avec au maximum ${decimals} décimales.`
        };
    }

    const [integer, fraction = ''] =
        raw.split('.');

    const padded = fraction.padEnd(
        decimals,
        '0'
    );

    const scaled =
        BigInt(integer) *
        (10n ** BigInt(decimals)) +
        BigInt(padded);

    if (
        scaled >
        BigInt(PRODUCT_LIMITS.SCALED_MAX)
    ) {
        return {
            valid: false,
            message: 'La valeur saisie est trop élevée.'
        };
    }

    return {
        valid: true,
        value: `${BigInt(integer)}.${padded}`,
        scaled: Number(scaled)
    };
}

export function validatePrice(value) {
    return validateDecimal(
        value,
        PRODUCT_LIMITS.PRICE_DECIMALS
    );
}

export function validateQuantity(value) {
    return validateDecimal(
        value,
        PRODUCT_LIMITS.QUANTITY_DECIMALS
    );
}

export function validateStatus(value) {
    if (typeof value !== 'boolean') {
        return {
            valid: false,
            message: 'Le statut sélectionné est invalide.'
        };
    }

    return {
        valid: true,
        value
    };
}

function validateForm(input, isCreate) {
    const errors = {};
    const data = {};

    const fields = [
        ['name', validateName],
        ['category_id', validateId],
        ['unit_id', validateId],
        ['purchase_price', validatePrice],
        ['selling_price', validatePrice],
        ['alert_threshold', validateQuantity]
    ];

    for (const [field, validator] of fields) {
        const result = validator(
            input?.[field]
        );

        if (!result.valid) {
            errors[field] = result.message;
        } else {
            data[field] = result.value;
        }
    }

    if (errors.category_id) {
        errors.category_id =
            'Veuillez sélectionner une catégorie.';
    }

    if (errors.unit_id) {
        errors.unit_id =
            'Veuillez sélectionner une unité.';
    }

    if (isCreate) {
        const status = validateStatus(
            input?.is_active ?? true
        );

        if (!status.valid) {
            errors.is_active = status.message;
        } else {
            data.is_active = status.value;
        }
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
        data
    };
}

export function validateCreateProduct(input = {}) {
    return validateForm(
        {
            ...input,
            purchase_price:
                input?.purchase_price ?? '0.00',
            alert_threshold:
                input?.alert_threshold ?? '0.000'
        },
        true
    );
}

export function validateUpdateProduct(input = {}) {
    return validateForm(input, false);
}

export function getInitialProductForm() {
    return {
        name: '',
        category_id: '',
        unit_id: '',
        purchase_price: '0.00',
        selling_price: '',
        alert_threshold: '0.000',
        is_active: true
    };
}

export function getEditProductForm(product) {
    return {
        name: product?.name ?? '',
        category_id: product?.category_id ?? '',
        unit_id: product?.unit_id ?? '',
        purchase_price:
            product?.purchase_price ?? '',
        selling_price:
            product?.selling_price ?? '',
        alert_threshold:
            product?.alert_threshold ?? '',
        is_active:
            product?.is_active === true
    };
}
