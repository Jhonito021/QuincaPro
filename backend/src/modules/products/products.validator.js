
export const PRODUCT_LIMITS = Object.freeze({
    NAME_MIN: 2,
    NAME_MAX: 150,

    PRICE_MAX: 9999999999999.99,
    PRICE_DECIMALS: 2,

    QUANTITY_MAX: 999999999999.999,
    QUANTITY_DECIMALS: 3,

    SCALED_MAX: 999999999999999,

    SEARCH_MAX: 150,

    PAGE_MAX: 1000000,
    LIMIT_MAX: 100
});

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const CREATE_FIELDS = new Set([
    'name',
    'category_id',
    'unit_id',
    'purchase_price',
    'selling_price',
    'alert_threshold',
    'is_active'
]);

const UPDATE_FIELDS = new Set([
    'name',
    'category_id',
    'unit_id',
    'purchase_price',
    'selling_price',
    'alert_threshold'
]);

const FILTER_FIELDS = new Set([
    'page',
    'limit',
    'search',
    'status',
    'category_id',
    'unit_id',
    'stock'
]);

function success(data) {
    return {
        valid: true,
        errors: {},
        data
    };
}

function failure(errors) {
    return {
        valid: false,
        message: 'Veuillez corriger les erreurs du formulaire.',
        errors
    };
}

function isObject(value) {
    return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value)
    );
}

function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(
        object,
        key
    );
}

function characterLength(value) {
    return Array.from(value).length;
}

function checkUnknownFields(input, allowedFields, errors) {
    for (const field of Object.keys(input)) {
        if (!allowedFields.has(field)) {
            errors[`field_${field}`] =
                `Le champ ${field} n'est pas autorisé.`;
        }
    }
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

export function validateName(value) {
    if (typeof value !== 'string') {
        return {
            valid: false,
            message: 'La désignation est obligatoire.'
        };
    }

    const name = normalizeName(value);
    const length = characterLength(name);

    if (
        length < PRODUCT_LIMITS.NAME_MIN ||
        length > PRODUCT_LIMITS.NAME_MAX
    ) {
        return {
            valid: false,
            message:
                'La désignation doit contenir entre 2 et 150 caractères.'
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
    if (
        typeof value !== 'string' ||
        !UUID_REGEX.test(value)
    ) {
        return {
            valid: false,
            message: 'Identifiant invalide.'
        };
    }

    return {
        valid: true,
        value
    };
}

function validateDecimal(value, decimals, label) {
    if (
        typeof value !== 'number' &&
        typeof value !== 'string'
    ) {
        return {
            valid: false,
            message: `${label} doit être un nombre valide.`
        };
    }

    if (
        typeof value === 'number' &&
        !Number.isFinite(value)
    ) {
        return {
            valid: false,
            message: `${label} doit être un nombre valide.`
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
            message:
                `${label} doit être positif ou nul, ` +
                `avec au maximum ${decimals} décimales.`
        };
    }

    const [whole, fraction = ''] = raw.split('.');

    const scale = 10n ** BigInt(decimals);

    const scaled =
        BigInt(whole) * scale +
        BigInt(fraction.padEnd(decimals, '0'));

    if (scaled > BigInt(PRODUCT_LIMITS.SCALED_MAX)) {
        return {
            valid: false,
            message: `${label} dépasse la valeur maximale autorisée.`
        };
    }

    const integerValue = Number(scaled);

    const canonical =
        `${scaled / scale}.` +
        String(scaled % scale).padStart(decimals, '0');

    return {
        valid: true,
        value: canonical,
        scaled: integerValue
    };
}

export function validatePrice(value) {
    return validateDecimal(
        value,
        PRODUCT_LIMITS.PRICE_DECIMALS,
        'Le prix'
    );
}

export function validateQuantity(value) {
    return validateDecimal(
        value,
        PRODUCT_LIMITS.QUANTITY_DECIMALS,
        'La quantité'
    );
}

export function validateStatus(value) {
    if (typeof value !== 'boolean') {
        return {
            valid: false,
            message: 'Le statut doit être un booléen.'
        };
    }

    return {
        valid: true,
        value
    };
}

function assignValidation(
    field,
    result,
    data,
    errors
) {
    if (!result.valid) {
        errors[field] = result.message;
        return;
    }

    data[field] = result.value;
}

export function validateCreateProduct(input = {}) {
    if (!isObject(input)) {
        return failure({
            body: 'Les données du produit sont invalides.'
        });
    }

    const errors = {};
    const data = {};

    checkUnknownFields(
        input,
        CREATE_FIELDS,
        errors
    );

    assignValidation(
        'name',
        validateName(input.name),
        data,
        errors
    );

    assignValidation(
        'category_id',
        validateId(input.category_id),
        data,
        errors
    );

    assignValidation(
        'unit_id',
        validateId(input.unit_id),
        data,
        errors
    );

    assignValidation(
        'purchase_price',
        validatePrice(
            hasOwn(input, 'purchase_price')
                ? input.purchase_price
                : 0
        ),
        data,
        errors
    );

    assignValidation(
        'selling_price',
        validatePrice(input.selling_price),
        data,
        errors
    );

    assignValidation(
        'alert_threshold',
        validateQuantity(
            hasOwn(input, 'alert_threshold')
                ? input.alert_threshold
                : 0
        ),
        data,
        errors
    );

    assignValidation(
        'is_active',
        validateStatus(
            hasOwn(input, 'is_active')
                ? input.is_active
                : true
        ),
        data,
        errors
    );

    if (Object.keys(errors).length > 0) {
        return failure(errors);
    }

    return success(data);
}

export function validateUpdateProduct(input = {}) {
    if (!isObject(input)) {
        return failure({
            body: 'Les données du produit sont invalides.'
        });
    }

    const errors = {};
    const data = {};

    checkUnknownFields(
        input,
        UPDATE_FIELDS,
        errors
    );

    const validators = {
        name: validateName,
        category_id: validateId,
        unit_id: validateId,
        purchase_price: validatePrice,
        selling_price: validatePrice,
        alert_threshold: validateQuantity
    };

    for (const [field, validator] of Object.entries(validators)) {
        if (hasOwn(input, field)) {
            assignValidation(
                field,
                validator(input[field]),
                data,
                errors
            );
        }
    }

    if (
        Object.keys(data).length === 0 &&
        Object.keys(errors).length === 0
    ) {
        errors.body =
            'Au moins un champ doit être renseigné.';
    }

    if (Object.keys(errors).length > 0) {
        return failure(errors);
    }

    return success(data);
}

export function validateProductStatus(input = {}) {
    if (!isObject(input)) {
        return failure({
            body: 'Les données sont invalides.'
        });
    }

    const errors = {};
    const data = {};

    checkUnknownFields(
        input,
        new Set(['is_active']),
        errors
    );

    assignValidation(
        'is_active',
        validateStatus(input.is_active),
        data,
        errors
    );

    if (Object.keys(errors).length > 0) {
        return failure(errors);
    }

    return success(data);
}

function parsePositiveInteger(value, fallback, max) {
    if (value === undefined) {
        return fallback;
    }

    if (
        typeof value !== 'string' &&
        typeof value !== 'number'
    ) {
        return null;
    }

    if (!/^\d+$/.test(String(value))) {
        return null;
    }

    const number = Number(value);

    if (
        !Number.isSafeInteger(number) ||
        number < 1 ||
        number > max
    ) {
        return null;
    }

    return number;
}

export function validateProductFilters(input = {}) {
    if (!isObject(input)) {
        return failure({
            filters: 'Les filtres sont invalides.'
        });
    }

    const errors = {};

    checkUnknownFields(
        input,
        FILTER_FIELDS,
        errors
    );

    const page = parsePositiveInteger(
        input.page,
        1,
        PRODUCT_LIMITS.PAGE_MAX
    );

    const limit = parsePositiveInteger(
        input.limit,
        20,
        PRODUCT_LIMITS.LIMIT_MAX
    );

    if (page === null) {
        errors.page = 'Numéro de page invalide.';
    }

    if (limit === null) {
        errors.limit = 'Limite de pagination invalide.';
    }

    let search = '';

    if (input.search !== undefined) {
        if (typeof input.search !== 'string') {
            errors.search = 'Recherche invalide.';
        } else {
            search = normalizeName(input.search);

            if (
                characterLength(search) >
                    PRODUCT_LIMITS.SEARCH_MAX ||
                /[\u0000-\u001F\u007F-\u009F]/u.test(search)
            ) {
                errors.search = 'Recherche invalide.';
            }
        }
    }

    const status =
        input.status === undefined
            ? 'all'
            : input.status;

    if (!['all', 'active', 'inactive'].includes(status)) {
        errors.status = 'Filtre de statut invalide.';
    }

    const stock =
        input.stock === undefined
            ? 'all'
            : input.stock;

    if (
        !['all', 'available', 'low', 'out'].includes(stock)
    ) {
        errors.stock = 'Filtre de stock invalide.';
    }

    const data = {
        page,
        limit,
        search,
        status,
        stock,
        category_id: null,
        unit_id: null
    };

    for (const field of ['category_id', 'unit_id']) {
        if (
            input[field] !== undefined &&
            input[field] !== ''
        ) {
            assignValidation(
                field,
                validateId(input[field]),
                data,
                errors
            );
        }
    }

    if (Object.keys(errors).length > 0) {
        return failure(errors);
    }

    data.offset = (page - 1) * limit;

    return success(data);
}
