
import db from '../../config/sqlite.js';

import {
    mapLocalProduct,
    toSqlitePrice,
    toSqliteQuantity
} from './products.mapper.js';

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

const SELECT_PRODUCT = `
    SELECT
        p.*,
        c.name AS category_name,
        u.name AS unit_name,
        u.symbol AS unit_symbol
    FROM products p
    INNER JOIN categories c
        ON c.id = p.category_id
    INNER JOIN units u
        ON u.id = p.unit_id
`;

function escapeLike(value) {
    return value.replace(/[!%_]/g, '!$&');
}

function buildFilters(filters = {}) {
    const conditions = [
        'p.deleted_at IS NULL'
    ];

    const params = [];

    if (filters.search) {
        const search = `%${escapeLike(filters.search)}%`;

        conditions.push(`
            (
                p.reference LIKE ? ESCAPE '!'
                OR p.name LIKE ? ESCAPE '!'
                OR c.name LIKE ? ESCAPE '!'
            )
        `);

        params.push(search, search, search);
    }

    if (filters.status === 'active') {
        conditions.push('p.is_active = 1');
    }

    if (filters.status === 'inactive') {
        conditions.push('p.is_active = 0');
    }

    if (filters.category_id) {
        conditions.push('p.category_id = ?');
        params.push(filters.category_id);
    }

    if (filters.unit_id) {
        conditions.push('p.unit_id = ?');
        params.push(filters.unit_id);
    }

    if (filters.stock === 'out') {
        conditions.push('p.stock_quantity = 0');
    }

    if (filters.stock === 'low') {
        conditions.push(`
            p.stock_quantity > 0
            AND p.stock_quantity <= p.alert_threshold
        `);
    }

    if (filters.stock === 'available') {
        conditions.push(`
            p.stock_quantity > p.alert_threshold
        `);
    }

    return {
        where: conditions.join(' AND '),
        params
    };
}

export function findProductById(
    id,
    options = {}
) {
    const row = db.prepare(`
        ${SELECT_PRODUCT}
        WHERE p.id = ?
          AND p.deleted_at IS NULL
    `).get(id);

    return mapLocalProduct(row, options);
}

export function findProductByReference(
    reference,
    options = {}
) {
    const row = db.prepare(`
        ${SELECT_PRODUCT}
        WHERE p.reference = ? COLLATE NOCASE
          AND p.deleted_at IS NULL
    `).get(reference);

    return mapLocalProduct(row, options);
}

export function productReferenceExists(reference) {
    const row = db.prepare(`
        SELECT 1 AS found
        FROM products
        WHERE reference = ? COLLATE NOCASE
        LIMIT 1
    `).get(reference);

    return Boolean(row);
}

export function findAllProducts(
    filters = {},
    options = {}
) {
    const {
        page = 1,
        limit = 20,
        offset = (page - 1) * limit
    } = filters;

    const { where, params } = buildFilters(filters);

    const count = db.prepare(`
        SELECT COUNT(*) AS total
        FROM products p
        INNER JOIN categories c
            ON c.id = p.category_id
        INNER JOIN units u
            ON u.id = p.unit_id
        WHERE ${where}
    `).get(...params);

    const rows = db.prepare(`
        ${SELECT_PRODUCT}
        WHERE ${where}
        ORDER BY
            p.name COLLATE NOCASE ASC,
            p.id ASC
        LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    const total = Number(count.total);

    return {
        data: rows.map(
            row => mapLocalProduct(row, options)
        ),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

export function findActiveProducts(
    options = {}
) {
    const rows = db.prepare(`
        ${SELECT_PRODUCT}
        WHERE p.deleted_at IS NULL
          AND p.is_active = 1
        ORDER BY
            p.name COLLATE NOCASE ASC,
            p.id ASC
    `).all();

    return rows.map(
        row => mapLocalProduct(row, options)
    );
}

export function createProduct(product) {
    db.prepare(`
        INSERT INTO products (
            id,
            reference,
            name,
            category_id,
            unit_id,
            purchase_price,
            selling_price,
            stock_quantity,
            alert_threshold,
            is_active,
            created_at,
            updated_at,
            sync_status
        )
        VALUES (
            ?, ?, ?, ?, ?, ?, ?, 0, ?, ?,
            ${NOW},
            ${NOW},
            'pending'
        )
    `).run(
        product.id,
        product.reference,
        product.name,
        product.category_id,
        product.unit_id,
        toSqlitePrice(product.purchase_price),
        toSqlitePrice(product.selling_price),
        toSqliteQuantity(product.alert_threshold),
        product.is_active ? 1 : 0
    );

    return findProductById(product.id, {
        includePurchasePrice: true
    });
}

export function updateProduct(id, data) {
    const fields = [];
    const params = [];

    const converters = {
        name: value => value,
        category_id: value => value,
        unit_id: value => value,
        purchase_price: toSqlitePrice,
        selling_price: toSqlitePrice,
        alert_threshold: toSqliteQuantity
    };

    for (const [field, converter] of Object.entries(converters)) {
        if (
            Object.prototype.hasOwnProperty.call(
                data,
                field
            )
        ) {
            fields.push(`${field} = ?`);
            params.push(converter(data[field]));
        }
    }

    if (fields.length === 0) {
        return findProductById(id, {
            includePurchasePrice: true
        });
    }

    fields.push(
        `updated_at = ${NOW}`,
        "sync_status = 'pending'"
    );

    db.prepare(`
        UPDATE products
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(...params, id);

    return findProductById(id, {
        includePurchasePrice: true
    });
}

export function updateProductStatus(
    id,
    isActive
) {
    db.prepare(`
        UPDATE products
        SET
            is_active = ?,
            updated_at = ${NOW},
            sync_status = 'pending'
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(isActive ? 1 : 0, id);

    return findProductById(id, {
        includePurchasePrice: true
    });
}

export function softDeleteProduct(id) {
    const result = db.prepare(`
        UPDATE products
        SET
            deleted_at = ${NOW},
            updated_at = ${NOW},
            is_active = 0,
            sync_status = 'pending'
        WHERE id = ?
          AND deleted_at IS NULL
          AND stock_quantity = 0
    `).run(id);

    return result.changes === 1;
}

export function getProductStats() {
    const row = db.prepare(`
        SELECT
            COUNT(*) AS total,

            COALESCE(SUM(
                CASE WHEN is_active = 1
                    THEN 1 ELSE 0 END
            ), 0) AS active,

            COALESCE(SUM(
                CASE WHEN is_active = 0
                    THEN 1 ELSE 0 END
            ), 0) AS inactive,

            COALESCE(SUM(
                CASE WHEN is_active = 1
                    AND stock_quantity > 0
                    AND stock_quantity <= alert_threshold
                    THEN 1 ELSE 0 END
            ), 0) AS low_stock,

            COALESCE(SUM(
                CASE WHEN is_active = 1
                    AND stock_quantity = 0
                    THEN 1 ELSE 0 END
            ), 0) AS out_of_stock

        FROM products
        WHERE deleted_at IS NULL
    `).get();

    return {
        total: Number(row.total),
        active: Number(row.active),
        inactive: Number(row.inactive),
        low_stock: Number(row.low_stock),
        out_of_stock: Number(row.out_of_stock)
    };
}

export function categoryHasProducts(categoryId) {
    return Boolean(
        db.prepare(`
            SELECT 1 AS found
            FROM products
            WHERE category_id = ?
              AND deleted_at IS NULL
            LIMIT 1
        `).get(categoryId)
    );
}

export function unitHasProducts(unitId) {
    return Boolean(
        db.prepare(`
            SELECT 1 AS found
            FROM products
            WHERE unit_id = ?
              AND deleted_at IS NULL
            LIMIT 1
        `).get(unitId)
    );
}
