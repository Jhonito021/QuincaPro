
import pool from '../../config/mysql.js';

import {
    mapRemoteProduct
} from './products.mapper.js';

const NOW = 'UTC_TIMESTAMP(3)';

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

export async function findProductById(
    id,
    options = {},
    connection = pool
) {
    const [rows] = await connection.execute(`
        ${SELECT_PRODUCT}
        WHERE p.id = ?
          AND p.deleted_at IS NULL
    `, [id]);

    return mapRemoteProduct(
        rows[0],
        options
    );
}

export async function findProductByReference(
    reference,
    options = {},
    connection = pool
) {
    const [rows] = await connection.execute(`
        ${SELECT_PRODUCT}
        WHERE p.reference = ?
          AND p.deleted_at IS NULL
    `, [reference]);

    return mapRemoteProduct(
        rows[0],
        options
    );
}

export async function productReferenceExists(
    reference,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT 1 AS found
        FROM products
        WHERE reference = ?
        LIMIT 1
    `, [reference]);

    return rows.length > 0;
}

export async function findAllProducts(
    filters = {},
    options = {},
    connection = pool
) {
    const {
        page = 1,
        limit = 20,
        offset = (page - 1) * limit
    } = filters;

    const { where, params } = buildFilters(filters);

    const [countRows] = await connection.execute(`
        SELECT COUNT(*) AS total
        FROM products p
        INNER JOIN categories c
            ON c.id = p.category_id
        INNER JOIN units u
            ON u.id = p.unit_id
        WHERE ${where}
    `, params);

    const [rows] = await connection.execute(`
        ${SELECT_PRODUCT}
        WHERE ${where}
        ORDER BY p.name ASC, p.id ASC
        LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    const total = Number(countRows[0].total);

    return {
        data: rows.map(
            row => mapRemoteProduct(row, options)
        ),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

export async function findActiveProducts(
    options = {},
    connection = pool
) {
    const [rows] = await connection.execute(`
        ${SELECT_PRODUCT}
        WHERE p.deleted_at IS NULL
          AND p.is_active = 1
        ORDER BY p.name ASC, p.id ASC
    `);

    return rows.map(
        row => mapRemoteProduct(row, options)
    );
}

export async function createProduct(
    product,
    connection = pool
) {
    await connection.execute(`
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
            sync_status,
            synced_at
        )
        VALUES (
            ?, ?, ?, ?, ?, ?, ?, 0, ?, ?,
            ${NOW},
            ${NOW},
            'synced',
            ${NOW}
        )
    `, [
        product.id,
        product.reference,
        product.name,
        product.category_id,
        product.unit_id,
        product.purchase_price,
        product.selling_price,
        product.alert_threshold,
        product.is_active ? 1 : 0
    ]);

    return findProductById(
        product.id,
        { includePurchasePrice: true },
        connection
    );
}

export async function updateProduct(
    id,
    data,
    connection = pool
) {
    const fields = [];
    const params = [];

    const allowedFields = [
        'name',
        'category_id',
        'unit_id',
        'purchase_price',
        'selling_price',
        'alert_threshold'
    ];

    for (const field of allowedFields) {
        if (
            Object.prototype.hasOwnProperty.call(
                data,
                field
            )
        ) {
            fields.push(`${field} = ?`);
            params.push(data[field]);
        }
    }

    if (fields.length === 0) {
        return findProductById(
            id,
            { includePurchasePrice: true },
            connection
        );
    }

    fields.push(
        `updated_at = ${NOW}`,
        "sync_status = 'synced'",
        `synced_at = ${NOW}`
    );

    await connection.execute(`
        UPDATE products
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `, [...params, id]);

    return findProductById(
        id,
        { includePurchasePrice: true },
        connection
    );
}

export async function updateProductStatus(
    id,
    isActive,
    connection = pool
) {
    await connection.execute(`
        UPDATE products
        SET
            is_active = ?,
            updated_at = ${NOW},
            sync_status = 'synced',
            synced_at = ${NOW}
        WHERE id = ?
          AND deleted_at IS NULL
    `, [isActive ? 1 : 0, id]);

    return findProductById(
        id,
        { includePurchasePrice: true },
        connection
    );
}

export async function softDeleteProduct(
    id,
    connection = pool
) {
    const [result] = await connection.execute(`
        UPDATE products
        SET
            deleted_at = ${NOW},
            updated_at = ${NOW},
            is_active = 0,
            sync_status = 'synced',
            synced_at = ${NOW}
        WHERE id = ?
          AND deleted_at IS NULL
          AND stock_quantity = 0
    `, [id]);

    return result.affectedRows === 1;
}

export async function getProductStats(
    connection = pool
) {
    const [rows] = await connection.execute(`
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
    `);

    const row = rows[0];

    return {
        total: Number(row.total),
        active: Number(row.active),
        inactive: Number(row.inactive),
        low_stock: Number(row.low_stock),
        out_of_stock: Number(row.out_of_stock)
    };
}

export async function categoryHasProducts(
    categoryId,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT 1 AS found
        FROM products
        WHERE category_id = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [categoryId]);

    return rows.length > 0;
}

export async function unitHasProducts(
    unitId,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT 1 AS found
        FROM products
        WHERE unit_id = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [unitId]);

    return rows.length > 0;
}
