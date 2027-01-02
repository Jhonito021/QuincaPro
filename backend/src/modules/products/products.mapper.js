
import {
    validatePrice,
    validateQuantity
} from './products.validator.js';

export function toSqlitePrice(value) {
    const result = validatePrice(value);

    if (!result.valid) {
        throw new TypeError(result.message);
    }

    return result.scaled;
}

export function toSqliteQuantity(value) {
    const result = validateQuantity(value);

    if (!result.valid) {
        throw new TypeError(result.message);
    }

    return result.scaled;
}

function fromScaled(value, decimals) {
    if (
        !Number.isSafeInteger(value) ||
        value < 0 ||
        value > 999999999999999
    ) {
        throw new TypeError('Valeur stockée invalide.');
    }

    const integer = BigInt(value);
    const scale = 10n ** BigInt(decimals);

    return (
        `${integer / scale}.` +
        String(integer % scale).padStart(decimals, '0')
    );
}

export function fromSqlitePrice(value) {
    return fromScaled(value, 2);
}

export function fromSqliteQuantity(value) {
    return fromScaled(value, 3);
}

function normalizeDate(value) {
    if (value === null || value === undefined) {
        return null;
    }

    if (value instanceof Date) {
        return value.toISOString();
    }

    let raw = String(value);

    if (raw.includes(' ')) {
        raw = raw.replace(' ', 'T');
    }

    if (!/(Z|[+-]\d{2}:\d{2})$/i.test(raw)) {
        raw += 'Z';
    }

    return new Date(raw).toISOString();
}

function mapProduct(row, source, options = {}) {
    if (!row) {
        return null;
    }

    const { includePurchasePrice = false } = options;

    const price = source === 'sqlite'
        ? fromSqlitePrice
        : value => {
            const result = validatePrice(value);

            if (!result.valid) {
                throw new TypeError(result.message);
            }

            return result.value;
        };

    const quantity = source === 'sqlite'
        ? fromSqliteQuantity
        : value => {
            const result = validateQuantity(value);

            if (!result.valid) {
                throw new TypeError(result.message);
            }

            return result.value;
        };

    const stockQuantity = quantity(row.stock_quantity);
    const alertThreshold = quantity(row.alert_threshold);

    const stock = validateQuantity(stockQuantity).scaled;
    const threshold = validateQuantity(alertThreshold).scaled;

    let stockStatus = 'available';

    if (stock === 0) {
        stockStatus = 'out';
    } else if (stock <= threshold) {
        stockStatus = 'low';
    }

    const product = {
        id: row.id,
        reference: row.reference,
        name: row.name,

        category_id: row.category_id,
        category_name: row.category_name ?? null,

        unit_id: row.unit_id,
        unit_name: row.unit_name ?? null,
        unit_symbol: row.unit_symbol ?? null,

        selling_price: price(row.selling_price),

        stock_quantity: stockQuantity,
        alert_threshold: alertThreshold,
        stock_status: stockStatus,

        is_active:
            row.is_active === true ||
            row.is_active === 1 ||
            row.is_active === '1',

        created_at: normalizeDate(row.created_at),
        updated_at: normalizeDate(row.updated_at),
        deleted_at: normalizeDate(row.deleted_at),

        sync_status: row.sync_status,
        synced_at: normalizeDate(row.synced_at)
    };

    if (includePurchasePrice) {
        product.purchase_price = price(
            row.purchase_price
        );
    }

    return product;
}

export function mapLocalProduct(row, options = {}) {
    return mapProduct(row, 'sqlite', options);
}

export function mapRemoteProduct(row, options = {}) {
    return mapProduct(row, 'mysql', options);
}
