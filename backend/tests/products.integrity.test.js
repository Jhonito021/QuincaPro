
import assert from 'node:assert/strict';

import db from '../src/config/sqlite.js';
import pool from '../src/config/mysql.js';

import {
    isValidProductReference
} from '../src/modules/products/products.reference.js';

let passed = 0;

async function test(name, callback) {
    await callback();
    passed++;
    console.log(`OK - ${name}`);
}

async function localQuery(sql) {
    return db.prepare(sql).all();
}

async function remoteQuery(sql) {
    const [rows] = await pool.execute(sql);
    return rows;
}

const checks = [
    {
        name: 'Aucune categorie orpheline',
        sql: `
            SELECT p.id
            FROM products p
            LEFT JOIN categories c
                ON c.id = p.category_id
            WHERE c.id IS NULL
        `
    },
    {
        name: 'Aucune unite orpheline',
        sql: `
            SELECT p.id
            FROM products p
            LEFT JOIN units u
                ON u.id = p.unit_id
            WHERE u.id IS NULL
        `
    },
    {
        name: 'Aucune categorie supprimee utilisee',
        sql: `
            SELECT p.id
            FROM products p
            JOIN categories c
                ON c.id = p.category_id
            WHERE p.deleted_at IS NULL
              AND c.deleted_at IS NOT NULL
        `
    },
    {
        name: 'Aucune unite supprimee utilisee',
        sql: `
            SELECT p.id
            FROM products p
            JOIN units u
                ON u.id = p.unit_id
            WHERE p.deleted_at IS NULL
              AND u.deleted_at IS NOT NULL
        `
    },
    {
        name: 'Aucune reference dupliquee',
        sql: `
            SELECT reference
            FROM products
            GROUP BY UPPER(reference)
            HAVING COUNT(*) > 1
        `
    },
    {
        name: 'Aucun prix achat negatif',
        sql: `
            SELECT id
            FROM products
            WHERE purchase_price < 0
        `
    },
    {
        name: 'Aucun prix vente negatif',
        sql: `
            SELECT id
            FROM products
            WHERE selling_price < 0
        `
    },
    {
        name: 'Aucun stock negatif',
        sql: `
            SELECT id
            FROM products
            WHERE stock_quantity < 0
        `
    },
    {
        name: 'Aucun seuil negatif',
        sql: `
            SELECT id
            FROM products
            WHERE alert_threshold < 0
        `
    },
    {
        name: 'Aucun produit supprime encore actif',
        sql: `
            SELECT id
            FROM products
            WHERE deleted_at IS NOT NULL
              AND is_active <> 0
        `
    },
    {
        name: 'Aucun produit supprime avec stock',
        sql: `
            SELECT id
            FROM products
            WHERE deleted_at IS NOT NULL
              AND stock_quantity <> 0
        `
    },
    {
        name: 'Statuts de synchronisation valides',
        sql: `
            SELECT id
            FROM products
            WHERE sync_status IS NULL
               OR sync_status NOT IN (
                   'pending',
                   'synced',
                   'conflict'
               )
        `
    },
    {
        name: 'Statuts actifs valides',
        sql: `
            SELECT id
            FROM products
            WHERE is_active IS NULL
               OR is_active NOT IN (0, 1)
        `
    },
    {
        name: 'Dates obligatoires presentes',
        sql: `
            SELECT id
            FROM products
            WHERE created_at IS NULL
               OR updated_at IS NULL
        `
    }
];

try {
    for (const [name, query] of [
        ['SQLite', localQuery],
        ['MySQL', remoteQuery]
    ]) {
        for (const check of checks) {
            await test(
                `${name} : ${check.name}`,
                async () => {
                    const rows = await query(
                        check.sql
                    );

                    assert.equal(
                        rows.length,
                        0,
                        JSON.stringify(rows.slice(0, 10))
                    );
                }
            );
        }

        await test(
            `${name} : format des references`,
            async () => {
                const rows = await query(`
                    SELECT id, reference
                    FROM products
                `);

                for (const row of rows) {
                    assert.ok(
                        isValidProductReference(
                            row.reference
                        ),
                        `Reference invalide : ${row.id}`
                    );
                }
            }
        );

        await test(
            `${name} : correspondance reference et UUID`,
            async () => {
                const rows = await query(`
                    SELECT id, reference
                    FROM products
                `);

                for (const row of rows) {
                    assert.equal(
                        row.reference,
                        `ART-${row.id.toUpperCase()}`
                    );
                }
            }
        );
    }

    await test('SQLite : cles etrangeres activees', () => {
        const result = db.pragma(
            'foreign_keys',
            { simple: true }
        );

        assert.equal(result, 1);
    });

    await test('SQLite : integrite referentielle', () => {
        const violations = db.pragma(
            'foreign_key_check'
        );

        assert.equal(
            violations.length,
            0,
            JSON.stringify(violations)
        );
    });

    await test('SQLite : integrite physique', () => {
        const result = db.pragma(
            'integrity_check',
            { simple: true }
        );

        assert.equal(result, 'ok');
    });

    await test('MySQL : cles etrangeres activees', async () => {
        const [rows] = await pool.execute(`
            SELECT
                @@SESSION.foreign_key_checks AS enabled
        `);

        assert.equal(
            Number(rows[0].enabled),
            1
        );
    });

    console.log(
        `\nRESULTAT : ${passed}/36 tests reussis.`
    );

} finally {
    db.close();
    await pool.end();
}
