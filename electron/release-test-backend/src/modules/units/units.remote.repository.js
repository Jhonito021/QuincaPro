
import pool from '../../config/mysql.js';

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

export async function findUnitById(
    id,
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE id = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [id]);

    return normalizeUnit(rows[0]);
}

async function findUnitByField(
    field,
    value,
    connection
) {
    if (!['name', 'symbol'].includes(field)) {
        throw new Error('Champ invalide.');
    }

    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE ${field} = ?
          AND deleted_at IS NULL
        LIMIT 1
    `, [value]);

    if (rows.length > 0) {
        return normalizeUnit(rows[0]);
    }

    const [units] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE deleted_at IS NULL
    `);

    const key = comparisonKey(value);

    return normalizeUnit(
        units.find(
            unit => comparisonKey(unit[field]) === key
        )
    );
}

export async function findUnitByName(
    name,
    connection = pool
) {
    return findUnitByField(
        'name',
        name,
        connection
    );
}

export async function findUnitBySymbol(
    symbol,
    connection = pool
) {
    return findUnitByField(
        'symbol',
        symbol,
        connection
    );
}

async function unitFieldExists(
    field,
    value,
    excludeId,
    connection
) {
    if (!['name', 'symbol'].includes(field)) {
        throw new Error('Champ invalide.');
    }

    const conditions = [`${field} = ?`];
    const params = [value];

    if (excludeId !== null) {
        conditions.push('id <> ?');
        params.push(excludeId);
    }

    const [rows] = await connection.execute(`
        SELECT id
        FROM units
        WHERE ${conditions.join(' AND ')}
        LIMIT 1
    `, params);

    if (rows.length > 0) {
        return true;
    }

    const [units] = await connection.execute(`
        SELECT id, ${field}
        FROM units
    `);

    const key = comparisonKey(value);

    return units.some(unit => (
        unit.id !== excludeId &&
        comparisonKey(unit[field]) === key
    ));
}

export async function unitNameExists(
    name,
    excludeId = null,
    connection = pool
) {
    return unitFieldExists(
        'name',
        name,
        excludeId,
        connection
    );
}

export async function unitSymbolExists(
    symbol,
    excludeId = null,
    connection = pool
) {
    return unitFieldExists(
        'symbol',
        symbol,
        excludeId,
        connection
    );
}

export async function findAllUnits({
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

    const [countRows] = await connection.execute(`
        SELECT COUNT(*) AS total
        FROM units
        WHERE ${where}
    `, params);

    const total = Number(countRows[0].total);

    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE ${where}
        ORDER BY name ASC, id ASC
        LIMIT ? OFFSET ?
    `, [
        ...params,
        Number(limit),
        Number(offset)
    ]);

    return {
        data: rows.map(normalizeUnit),

        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit)
        }
    };
}

export async function findActiveUnits(
    connection = pool
) {
    const [rows] = await connection.execute(`
        SELECT ${PUBLIC_COLUMNS}
        FROM units
        WHERE deleted_at IS NULL
          AND is_active = 1
        ORDER BY name ASC, id ASC
    `);

    return rows.map(normalizeUnit);
}

export async function createUnit(
    data,
    connection = pool
) {
    await connection.execute(`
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
            UTC_TIMESTAMP(3),
            UTC_TIMESTAMP(3),
            'synced',
            UTC_TIMESTAMP(3)
        )
    `, [
        data.id,
        data.name,
        data.symbol,
        data.is_active === false ? 0 : 1
    ]);

    return findUnitById(
        data.id,
        connection
    );
}

export async function updateUnit(
    id,
    data,
    connection = pool
) {
    const fields = [];
    const params = [];

    for (const field of ['name', 'symbol']) {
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
        return findUnitById(id, connection);
    }

    fields.push(
        'updated_at = UTC_TIMESTAMP(3)',
        "sync_status = 'synced'",
        'synced_at = UTC_TIMESTAMP(3)'
    );

    await connection.execute(`
        UPDATE units
        SET ${fields.join(', ')}
        WHERE id = ?
          AND deleted_at IS NULL
    `, [...params, id]);

    return findUnitById(id, connection);
}

export async function updateUnitStatus(
    id,
    isActive,
    connection = pool
) {
    await connection.execute(`
        UPDATE units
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

    return findUnitById(id, connection);
}

export async function softDeleteUnit(
    id,
    connection = pool
) {
    const [result] = await connection.execute(`
        UPDATE units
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

export async function getUnitStats(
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

        FROM units
        WHERE deleted_at IS NULL
    `);

    return {
        total: Number(rows[0].total),
        active: Number(rows[0].active),
        inactive: Number(rows[0].inactive)
    };
}
