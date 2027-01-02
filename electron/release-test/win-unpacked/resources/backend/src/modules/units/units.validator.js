
const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_STATUSES = [
    'all',
    'active',
    'inactive'
];

function isObject(value) {
    return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value)
    );
}

function hasField(object, field) {
    return Object.prototype.hasOwnProperty.call(
        object,
        field
    );
}

function valid(value) {
    return {
        valid: true,
        value
    };
}

function invalid(message) {
    return {
        valid: false,
        message
    };
}

function buildResult(data, errors) {
    if (Object.keys(errors).length > 0) {
        return {
            valid: false,
            message: 'Les données fournies sont invalides.',
            errors
        };
    }

    return {
        valid: true,
        data
    };
}

function validateAllowedFields(input, allowedFields) {
    const errors = {};

    for (const field of Object.keys(input)) {
        if (!allowedFields.includes(field)) {
            errors.fields =
                'Un ou plusieurs champs ne sont pas autorisés.';
            break;
        }
    }

    return errors;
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

    return value
        .normalize('NFC')
        .trim();
}

export function validateName(value) {
    if (typeof value !== 'string') {
        return invalid(
            'Le nom de l’unité est obligatoire.'
        );
    }

    const name = normalizeName(value);
    const length = Array.from(name).length;

    if (length < 2 || length > 100) {
        return invalid(
            'Le nom doit contenir entre 2 et 100 caractères.'
        );
    }

    if (/[\u0000-\u001F\u007F]/u.test(name)) {
        return invalid(
            'Le nom contient des caractères invalides.'
        );
    }

    return valid(name);
}

export function validateSymbol(value) {
    if (typeof value !== 'string') {
        return invalid(
            'Le symbole de l’unité est obligatoire.'
        );
    }

    const symbol = normalizeSymbol(value);
    const length = Array.from(symbol).length;

    if (length < 1 || length > 20) {
        return invalid(
            'Le symbole doit contenir entre 1 et 20 caractères.'
        );
    }

    if (/[\s\u0000-\u001F\u007F]/u.test(symbol)) {
        return invalid(
            'Le symbole ne doit contenir aucun espace ni caractère de contrôle.'
        );
    }

    return valid(symbol);
}

export function validateStatus(value) {
    if (typeof value !== 'boolean') {
        return invalid(
            'Le statut doit être un booléen.'
        );
    }

    return valid(value);
}

export function validateUnitId(value) {
    if (
        typeof value !== 'string' ||
        !UUID_REGEX.test(value)
    ) {
        return invalid(
            'Identifiant d’unité invalide.'
        );
    }

    return valid(value.toLowerCase());
}

export function validateCreateUnit(input = {}) {
    if (!isObject(input)) {
        return buildResult({}, {
            body: 'Les données doivent être un objet.'
        });
    }

    const errors = validateAllowedFields(input, [
        'name',
        'symbol',
        'is_active'
    ]);

    const data = {};

    const name = validateName(input.name);

    const symbol = validateSymbol(input.symbol);

    const status = validateStatus(
        hasField(input, 'is_active')
            ? input.is_active
            : true
    );

    if (name.valid) {
        data.name = name.value;
    } else {
        errors.name = name.message;
    }

    if (symbol.valid) {
        data.symbol = symbol.value;
    } else {
        errors.symbol = symbol.message;
    }

    if (status.valid) {
        data.is_active = status.value;
    } else {
        errors.is_active = status.message;
    }

    return buildResult(data, errors);
}

export function validateUpdateUnit(input = {}) {
    if (!isObject(input)) {
        return buildResult({}, {
            body: 'Les données doivent être un objet.'
        });
    }

    const errors = validateAllowedFields(input, [
        'name',
        'symbol'
    ]);

    const data = {};

    if (hasField(input, 'name')) {
        const result = validateName(input.name);

        if (result.valid) {
            data.name = result.value;
        } else {
            errors.name = result.message;
        }
    }

    if (hasField(input, 'symbol')) {
        const result = validateSymbol(input.symbol);

        if (result.valid) {
            data.symbol = result.value;
        } else {
            errors.symbol = result.message;
        }
    }

    if (
        !hasField(input, 'name') &&
        !hasField(input, 'symbol')
    ) {
        errors.body =
            'Au moins un champ doit être modifié.';
    }

    return buildResult(data, errors);
}

export function validateChangeStatus(input = {}) {
    if (!isObject(input)) {
        return buildResult({}, {
            body: 'Les données doivent être un objet.'
        });
    }

    const errors = validateAllowedFields(input, [
        'is_active'
    ]);

    const status = validateStatus(input.is_active);

    if (!status.valid) {
        errors.is_active = status.message;
    }

    return buildResult(
        status.valid
            ? { is_active: status.value }
            : {},
        errors
    );
}

function validateInteger(value, min, max) {
    if (
        typeof value !== 'number' &&
        (
            typeof value !== 'string' ||
            !/^\d+$/.test(value)
        )
    ) {
        return false;
    }

    const number = Number(value);

    return (
        Number.isSafeInteger(number) &&
        number >= min &&
        number <= max
    );
}

export function validateUnitFilters(query = {}) {
    if (!isObject(query)) {
        return buildResult({}, {
            query: 'Filtres invalides.'
        });
    }

    const errors = {};

    const page = hasField(query, 'page')
        ? query.page
        : 1;

    const limit = hasField(query, 'limit')
        ? query.limit
        : 20;

    const search = hasField(query, 'search')
        ? query.search
        : '';

    const status = hasField(query, 'status')
        ? query.status
        : 'all';

    if (!validateInteger(page, 1, 1000000)) {
        errors.page =
            'Le numéro de page est invalide.';
    }

    if (!validateInteger(limit, 1, 100)) {
        errors.limit =
            'La limite doit être comprise entre 1 et 100.';
    }

    if (
        typeof search !== 'string' ||
        Array.from(search).length > 150
    ) {
        errors.search =
            'La recherche ne doit pas dépasser 150 caractères.';
    }

    if (!VALID_STATUSES.includes(status)) {
        errors.status =
            'Le filtre de statut est invalide.';
    }

    if (Object.keys(errors).length > 0) {
        return buildResult({}, errors);
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    return buildResult({
        page: pageNumber,
        limit: limitNumber,
        offset: (pageNumber - 1) * limitNumber,
        search: normalizeName(search),
        status
    }, {});
}
