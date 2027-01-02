
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import db from '../src/config/sqlite.js';
import pool from '../src/config/mysql.js';

import * as localProducts
    from '../src/modules/products/products.local.service.js';

import * as remoteProducts
    from '../src/modules/products/products.remote.service.js';

import * as localCategories
    from '../src/modules/categories/categories.local.service.js';

import * as remoteCategories
    from '../src/modules/categories/categories.remote.service.js';

import * as localUnits
    from '../src/modules/units/units.local.service.js';

import * as remoteUnits
    from '../src/modules/units/units.remote.service.js';

const mode = process.env.TEST_DB || 'sqlite';

if (!['sqlite', 'mysql'].includes(mode)) {
    throw new Error('TEST_DB invalide.');
}

const remote = mode === 'mysql';

const products = remote
    ? remoteProducts
    : localProducts;

const categories = remote
    ? remoteCategories
    : localCategories;

const units = remote
    ? remoteUnits
    : localUnits;

const suffix = randomUUID().slice(0, 8);

let actor = null;
let categoryId = null;
let unitId = null;
let secondUnitId = null;
let productId = null;

let passed = 0;

async function test(name, callback) {
    await callback();
    passed++;
    console.log(`OK - ${name}`);
}

async function getAdmin() {
    const username =
        process.env.TEST_ADMIN_USERNAME || 'admin';

    const sql = `
        SELECT id
        FROM users
        WHERE username = ?
          AND role = 'admin'
          AND is_active = 1
          AND deleted_at IS NULL
        LIMIT 1
    `;

    if (remote) {
        const [rows] = await pool.execute(
            sql,
            [username]
        );

        return rows[0];
    }

    return db.prepare(sql).get(username);
}

/*
 * Injection reservee aux donnees de test.
 * Ne pas utiliser dans le code applicatif.
 */
async function setTestStock(quantity) {
    assert.ok(productId);

    const sql = `
        UPDATE products
        SET stock_quantity = ?
        WHERE id = ?
          AND deleted_at IS NULL
    `;

    if (remote) {
        const [result] = await pool.execute(
            sql,
            [quantity.toFixed(3), productId]
        );

        assert.equal(result.affectedRows, 1);
    } else {
        const result = db.prepare(sql).run(
            Math.round(quantity * 1000),
            productId
        );

        assert.equal(result.changes, 1);
    }
}

async function expectError(callback, status) {
    await assert.rejects(
        async () => callback(),
        error =>
            (error.statusCode || error.status) === status
    );
}

try {
    await test('Administrateur actif disponible', async () => {
        actor = await getAdmin();
        assert.ok(actor?.id);
    });

    await test('Creation categorie temporaire', async () => {
        const category = await categories.createCategory(
            actor,
            {
                name: `Stock Test ${suffix}`,
                is_active: true
            }
        );

        categoryId = category.id;
        assert.ok(categoryId);
    });

    await test('Creation des deux unites', async () => {
        const first = await units.createUnit(
            actor,
            {
                name: `Stock Unite A ${suffix}`,
                symbol: `a-${suffix}`,
                is_active: true
            }
        );

        unitId = first.id;

        const second = await units.createUnit(
            actor,
            {
                name: `Stock Unite B ${suffix}`,
                symbol: `b-${suffix}`,
                is_active: true
            }
        );

        secondUnitId = second.id;

        assert.ok(unitId);
        assert.ok(secondUnitId);
    });

    await test('Creation produit stock nul', async () => {
        const product = await products.createProduct(
            actor,
            {
                name: `Stock Produit ${suffix}`,
                category_id: categoryId,
                unit_id: unitId,
                purchase_price: '1000.00',
                selling_price: '1500.00',
                alert_threshold: '5.000',
                is_active: true
            }
        );

        productId = product.id;

        assert.equal(
            product.stock_quantity,
            '0.000'
        );
    });

    const stockCases = [
        [0, 'out'],
        [2.5, 'low'],
        [5, 'low'],
        [5.001, 'available'],
        [20, 'available']
    ];

    for (const [quantity, status] of stockCases) {
        await test(
            `Stock ${quantity} : ${status}`,
            async () => {
                await setTestStock(quantity);

                const product =
                    await products.getProduct(
                        actor,
                        productId
                    );

                assert.equal(
                    product.stock_quantity,
                    quantity.toFixed(3)
                );

                assert.equal(
                    product.stock_status,
                    status
                );
            }
        );
    }

    await test('Suppression avec stock refusee', async () => {
        await expectError(
            () => products.deleteProduct(
                actor,
                productId
            ),
            409
        );
    });

    await test('Changement unite avec stock refuse', async () => {
        await expectError(
            () => products.updateProduct(
                actor,
                productId,
                {
                    unit_id: secondUnitId
                }
            ),
            409
        );
    });

    await test('Modification directe du stock refusee', async () => {
        await expectError(
            () => products.updateProduct(
                actor,
                productId,
                {
                    stock_quantity: '100.000'
                }
            ),
            422
        );
    });

    await test('Stock et unite preserves', async () => {
        const product = await products.getProduct(
            actor,
            productId
        );

        assert.equal(
            product.stock_quantity,
            '20.000'
        );

        assert.equal(
            product.unit_id,
            unitId
        );
    });

    await test('Filtre stock disponible', async () => {
        const result = await products.getProducts(
            actor,
            {
                stock: 'available',
                category_id: categoryId
            }
        );

        assert.ok(
            result.data.some(
                product => product.id === productId
            )
        );
    });

    await test('Filtre stock faible', async () => {
        await setTestStock(3);

        const result = await products.getProducts(
            actor,
            {
                stock: 'low',
                category_id: categoryId
            }
        );

        assert.ok(
            result.data.some(
                product => product.id === productId
            )
        );
    });

    await test('Filtre rupture de stock', async () => {
        await setTestStock(0);

        const result = await products.getProducts(
            actor,
            {
                stock: 'out',
                category_id: categoryId
            }
        );

        assert.ok(
            result.data.some(
                product => product.id === productId
            )
        );
    });

    await test('Changement unite avec stock nul', async () => {
        const product = await products.updateProduct(
            actor,
            productId,
            {
                unit_id: secondUnitId
            }
        );

        assert.equal(
            product.unit_id,
            secondUnitId
        );
    });

    await test('Suppression avec stock nul', async () => {
        await products.deleteProduct(
            actor,
            productId
        );

        await expectError(
            () => products.getProduct(
                actor,
                productId
            ),
            404
        );

        productId = null;
    });

    console.log(
        `\nRESULTAT : ${passed}/18 tests reussis.`
    );

} finally {
    try {
        if (actor && productId) {
            await setTestStock(0);

            await products.deleteProduct(
                actor,
                productId
            );
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }

    if (actor) {
        const cleanup = [
            [categories.deleteCategory, categoryId],
            [units.deleteUnit, unitId],
            [units.deleteUnit, secondUnitId]
        ];

        for (const [remove, id] of cleanup) {
            if (!id) continue;

            try {
                await remove(actor, id);
            } catch (error) {
                console.error(error.message);
                process.exitCode = 1;
            }
        }
    }

    db.close();
    await pool.end();
}
