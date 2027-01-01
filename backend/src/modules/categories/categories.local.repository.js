
import db from '../../config/sqlite.js';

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

const NOW = `
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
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

export function findCategoryById(id) {
    const category = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE id = ?
          AND deleted_at IS NULL
    `).get(id);

    return normalizeCategory(category);
}

export function findCategoryByName(name) {
    const key = comparisonKey(name);

    const categories = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE deleted_at IS NULL
    `).all();

    const category = categories.find(
        item => comparisonKey(item.name) === key
    );

    return normalizeCategory(category);
}

export function categoryNameExists(
    name,
    excludeId = null
) {
    const key = comparisonKey(name);

    const categories = db.prepare(`
        SELECT id, name
        FROM categories
    `).all();

    return categories.some(category => (
        category.id !== excludeId &&
        comparisonKey(category.name) === key
    ));
}

export function findAllCategories({
    page = 1,
    limit = 20,
    offset = (page - 1) * limit,
    search = '',
    status = 'all'
} = {}) {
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

    const { total } = db.prepare(`
        SELECT COUNT(*) AS total
        FROM categories
        WHERE ${where}
    `).get(...params);

    const categories = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE ${where}
        ORDER BY name COLLATE NOCASE ASC, id ASC
        LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
        data: categories.map(normalizeCategory),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

export function findActiveCategories() {
    const categories = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM categories
        WHERE deleted_at IS NULL
          AND is_active = 1
        ORDER BY name COLLATE NOCASE ASC, id ASC
    `).all();

    return categories.map(normalizeCategory);
}

export function createCategory(data) {
    db.prepare(`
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
            ${NOW},
            ${NOW},
            'pending',
            NULL
        )
    `).run(
        data.id,
        data.name,
        data.description ?? null,
        data.is_active === false ? 0 : 1
    );

    return findCategoryById(data.id);
}

export function updateCategory(id, data) {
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
        return findCategoryById(id);
    }

    fields.push(
        `updated_at = ${NOW}`,
        "sync_status = 'pending'",
        'synced_at = NULL'
    );

    db.prepare(`
        UPDATE categories
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(...params, id);

    return findCategoryById(id);
}

export function updateCategoryStatus(
    id,
    isActive
) {
    db.prepare(`
        UPDATE categories
        SET is_active = ?,
            updated_at = ${NOW},
            sync_status = 'pending',
            synced_at = NULL
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(isActive ? 1 : 0, id);

    return findCategoryById(id);
}

export function softDeleteCategory(id) {
    const result = db.prepare(`
        UPDATE categories
        SET is_active = 0,
            deleted_at = ${NOW},
            updated_at = ${NOW},
            sync_status = 'pending',
            synced_at = NULL
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(id);

    return result.changes > 0;
}

export function getCategoryStats() {
    return db.prepare(`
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
    `).get();
}
