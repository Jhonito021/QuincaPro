
import pool from '../../config/mysql.js';

const PUBLIC_COLUMNS = `
    id,
    name,
    description,
    is_active,
    created_at,
    updated_at,
    deleted_at,
    sync_status,
    synced_at
`;

function normalizeCategory(category) {
    if (!category) {
        return null;
    }

    return {
        ...category,
        is_active: Boolean(category.is_active)
    };
}

function comparisonKey(value) {
    return value
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .trim();
}

function escapeLike(value) {
    return value.replace(/[!%_]/g, '!$&');
}

export async function findCategoryById(
    id,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE id = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [id]);

    return normalizeCategory(rows[0]);
}

export async function findCategoryByName(
    name,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE name = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [name]);

    if (rows.length > 0) {
        return normalizeCategory(rows[0]);
    }

    const [categories] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE deleted_at IS NULL
    `);

    const key = comparisonKey(name);

    return normalizeCategory(
        categories.find(
            category =>
                comparisonKey(category.name) === key
        )
    );
}

export async function categoryNameExists(
    name,
    excludeId = null,
    connection = pool
) {
    const conditions = ['name = ?'];
    const params = [name];

    if (excludeId !== null) {
        conditions.push('id <> ?');
        params.push(excludeId);
    }

    const [rows] = await connection.execute(`
        SELECT id
        FROM categories
        WHERE ${conditions.join(' AND ')}
        LIMIT 1
    `, params);

    if (rows.length > 0) {
        return true;
    }

    const [categories] = await connection.execute(`
        SELECT id, name
        FROM categories
    `);

    const key = comparisonKey(name);

    return categories.some(category => (
        category.id !== excludeId &&
        comparisonKey(category.name) === key
    ));
}

export async function findAllCategories({
    page = 1,
    limit = 20,
    offset = (page - 1) * limit,
    search = '',
    status = 'all'
} = {}, connection = pool) {
    const conditions = [
        'deleted_at IS NULL'
    ];

    const params = [];

    if (search) {
        const pattern = `%${escapeLike(search)}%`;

        conditions.push(`
            (
                name LIKE ? ESCAPE '!'
                OR description LIKE ? ESCAPE '!'
            )
        `);

        params.push(pattern, pattern);
    }

    if (status === 'active') {
        conditions.push('is_active = 1');
    }

    if (status === 'inactive') {
        conditions.push('is_active = 0');
    }

    const where = conditions.join(' AND ');

    const [countRows] = await connection.execute(`
        SELECT COUNT(*) AS total
        FROM categories
        WHERE ${where}
    `, params);

    const total = Number(countRows[0].total);

    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE ${where}
        ORDER BY name ASC, id ASC
        LIMIT ? OFFSET ?
    `, [
        ...params,
        Number(limit),
        Number(offset)
    ]);

    return {
        data: rows.map(normalizeCategory),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

export async function findActiveCategories(
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE deleted_at IS NULL
          AND is_active = 1
        ORDER BY name ASC, id ASC
    `);

    return rows.map(normalizeCategory);
}

export async function createCategory(
    data,
    connection = pool
) {
    await connection.execute(`
        INSERT INTO categories (
            id,
            name,
            description,
            is_active,
            created_at,
            updated_at,
            sync_status,
            synced_at
        )
        VALUES (
            ?, ?, ?, ?,
            UTC_TIMESTAMP(3),
            UTC_TIMESTAMP(3),
            'synced',
            UTC_TIMESTAMP(3)
        )
    `, [
        data.id,
        data.name,
        data.description ?? null,
        data.is_active === false ? 0 : 1
    ]);

    return findCategoryById(
        data.id,
        connection
    );
}

export async function updateCategory(
    id,
    data,
    connection = pool
) {
    const fields = [];
    const params = [];

    const allowedFields = [
        'name',
        'description'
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
        return findCategoryById(
            id,
            connection
        );
    }

    fields.push(
        'updated_at = UTC_TIMESTAMP(3)',
        "sync_status = 'synced'",
        'synced_at = UTC_TIMESTAMP(3)'
    );

    await connection.execute(`
        UPDATE categories
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `, [...params, id]);

    return findCategoryById(
        id,
        connection
    );
}

export async function updateCategoryStatus(
    id,
    isActive,
    connection = pool
) {
    await connection.execute(`
        UPDATE categories
        SET is_active = ?,
            updated_at = UTC_TIMESTAMP(3),
            sync_status = 'synced',
            synced_at = UTC_TIMESTAMP(3)
        WHERE id = ?
          AND deleted_at IS NULL
    `, [
        isActive ? 1 : 0,
        id
    ]);

    return findCategoryById(
        id,
        connection
    );
}

export async function softDeleteCategory(
    id,
    connection = pool
) {
    const [result] = await connection.execute(`
        UPDATE categories
        SET is_active = 0,
            deleted_at = UTC_TIMESTAMP(3),
            updated_at = UTC_TIMESTAMP(3),
            sync_status = 'synced',
            synced_at = UTC_TIMESTAMP(3)
        WHERE id = ?
          AND deleted_at IS NULL
    `, [id]);

    return result.affectedRows > 0;
}

export async function getCategoryStats(
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT
            COUNT(*) AS total,

            COALESCE(
                SUM(CASE
                    WHEN is_active = 1 THEN 1
                    ELSE 0
                END), 0
            ) AS active,

            COALESCE(
                SUM(CASE
                    WHEN is_active = 0 THEN 1
                    ELSE 0
                END), 0
            ) AS inactive

        FROM categories
        WHERE deleted_at IS NULL
    `);

    return {
        total: Number(rows[0].total),
        active: Number(rows[0].active),
        inactive: Number(rows[0].inactive)
    };
}

