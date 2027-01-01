import db from './src/config/sqlite.js';
import pool from './src/config/mysql.js';

const PUBLIC_COLUMNS = `
    id,
    name,
    symbol,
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

function normalizeUnit(unit) {
    if (!unit) {
        return null;
    }

    return {
        ...unit,
        is_active: Boolean(unit.is_active)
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

export function findUnitById(id) {
    const unit = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE id = ?
          AND deleted_at IS NULL
    `).get(id);

    return normalizeUnit(unit);
}

export function findUnitByName(name) {
    const key = comparisonKey(name);

    const units = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE deleted_at IS NULL
    `).all();

    return normalizeUnit(
        units.find(
            unit => comparisonKey(unit.name) === key
        )
    );
}

export function findUnitBySymbol(symbol) {
    const key = comparisonKey(symbol);

    const units = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE deleted_at IS NULL
    `).all();

    return normalizeUnit(
        units.find(
            unit => comparisonKey(unit.symbol) === key
        )
    );
}

export function unitNameExists(
    name,
    excludeId = null
) {
    const key = comparisonKey(name);

    const units = db.prepare(`
        SELECT id, name
        FROM units
    `).all();

    return units.some(unit => (
        unit.id !== excludeId &&
        comparisonKey(unit.name) === key
    ));
}

export function unitSymbolExists(
    symbol,
    excludeId = null
) {
    const key = comparisonKey(symbol);

    const units = db.prepare(`
        SELECT id, symbol
        FROM units
    `).all();

    return units.some(unit => (
        unit.id !== excludeId &&
        comparisonKey(unit.symbol) === key
    ));
}

export function findAllUnits({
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
                OR symbol LIKE ? ESCAPE '!'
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
        FROM units
        WHERE ${where}
    `).get(...params);

    const units = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE ${where}
        ORDER BY name COLLATE NOCASE ASC, id ASC
        LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
        data: units.map(normalizeUnit),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

export function findActiveUnits() {
    const units = db.prepare(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE deleted_at IS NULL
          AND is_active = 1
        ORDER BY name COLLATE NOCASE ASC, id ASC
    `).all();

    return units.map(normalizeUnit);
}

export function createUnit(data) {
    db.prepare(`
        INSERT INTO units (
            id,
            name,
            symbol,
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
        data.symbol,
        data.is_active === false ? 0 : 1
    );

    return findUnitById(data.id);
}

export function updateUnit(id, data) {
    const fields = [];
    const params = [];

    const allowedFields = [
        'name',
        'symbol'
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
        return findUnitById(id);
    }

    fields.push(
        `updated_at = ${NOW}`,
        "sync_status = 'pending'",
        'synced_at = NULL'
    );

    db.prepare(`
        UPDATE units
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(...params, id);

    return findUnitById(id);
}

export function updateUnitStatus(
    id,
    isActive
) {
    db.prepare(`
        UPDATE units
        SET is_active = ?,
            updated_at = ${NOW},
            sync_status = 'pending',
            synced_at = NULL
        WHERE id = ?
          AND deleted_at IS NULL
    `).run(isActive ? 1 : 0, id);

    return findUnitById(id);
}

export function softDeleteUnit(id) {
    const result = db.prepare(`
        UPDATE units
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

export function getUnitStats() {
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

        FROM units
        WHERE deleted_at IS NULL
    `).get();
}
