
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const BASE_URL =
    process.env.TEST_API_URL ||
    'http://127.0.0.1:3001/api';

const USERNAME =
    process.env.TEST_ADMIN_USERNAME || 'admin';

const PASSWORD =
    process.env.TEST_ADMIN_PASSWORD;

if (!PASSWORD) {
    throw new Error(
        'TEST_ADMIN_PASSWORD est obligatoire.'
    );
}

let token = null;
let categoryId = null;
let unitId = null;
let productId = null;
let reference = null;
let passed = 0;

const suffix = randomUUID().slice(0, 8);

const productName = `Produit Test ${suffix}`;

async function request(
    method,
    path,
    body = undefined
) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const options = {
        method,
        headers
    };

    if (body !== undefined) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(
        `${BASE_URL}${path}`,
        options
    );

    const data = await response.json();

    return {
        status: response.status,
        data
    };
}

function expectStatus(result, expected) {
    assert.equal(
        result.status,
        expected,
        JSON.stringify(result.data)
    );
}

async function test(name, callback) {
    await callback();

    passed++;

    console.log(`OK - ${name}`);
}

function productInput(overrides = {}) {
    return {
        name: productName,
        category_id: categoryId,
        unit_id: unitId,
        purchase_price: '1500.00',
        selling_price: '2000.00',
        alert_threshold: '5.000',
        is_active: true,
        ...overrides
    };
}

try {
    // 01
    await test('Connexion administrateur', async () => {
        const result = await request(
            'POST',
            '/auth/login',
            {
                username: USERNAME,
                password: PASSWORD
            }
        );

        expectStatus(result, 200);

        token = result.data.data.token;

        assert.ok(token);
    });

    // 02
    await test('Creation categorie temporaire', async () => {
        const result = await request(
            'POST',
            '/categories',
            {
                name: `Categorie Test ${suffix}`,
                description: 'Test produits',
                is_active: true
            }
        );

        expectStatus(result, 201);

        categoryId = result.data.data.id;

        assert.ok(categoryId);
    });

    // 03
    await test('Creation unite temporaire', async () => {
        const result = await request(
            'POST',
            '/units',
            {
                name: `Unite Test ${suffix}`,
                symbol: `u-${suffix}`,
                is_active: true
            }
        );

        expectStatus(result, 201);

        unitId = result.data.data.id;

        assert.ok(unitId);
    });

    // 04
    await test('Liste des produits', async () => {
        const result = await request(
            'GET',
            '/products'
        );

        expectStatus(result, 200);

        assert.ok(
            Array.isArray(result.data.data)
        );

        assert.ok(result.data.pagination);
    });

    // 05
    await test('Statistiques des produits', async () => {
        const result = await request(
            'GET',
            '/products/stats'
        );

        expectStatus(result, 200);

        for (const field of [
            'total',
            'active',
            'inactive',
            'low_stock',
            'out_of_stock'
        ]) {
            assert.equal(
                typeof result.data.data[field],
                'number'
            );
        }
    });

    // 06
    await test('Creation produit', async () => {
        const result = await request(
            'POST',
            '/products',
            productInput()
        );

        expectStatus(result, 201);

        const product = result.data.data;

        productId = product.id;
        reference = product.reference;

        assert.ok(productId);
        assert.ok(reference);
        assert.equal(product.name, productName);
    });

    // 07
    await test('Reference automatique', async () => {
        assert.equal(
            reference,
            `ART-${productId.toUpperCase()}`
        );
    });

    // 08
    await test('Stock initial nul', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.stock_quantity,
            '0.000'
        );
    });

    // 09
    await test('Prix achat administrateur', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.purchase_price,
            '1500.00'
        );
    });

    // 10
    await test('Prix de vente', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.selling_price,
            '2000.00'
        );
    });

    // 11
    await test('Recherche par designation', async () => {
        const result = await request(
            'GET',
            `/products?search=${encodeURIComponent(productName)}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );
    });

    // 12
    await test('Recherche par reference', async () => {
        const result = await request(
            'GET',
            `/products?search=${encodeURIComponent(reference)}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );
    });

    // 13
    await test('Filtre categorie', async () => {
        const result = await request(
            'GET',
            `/products?category_id=${categoryId}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );

        assert.ok(
            result.data.data.every(
                product =>
                    product.category_id === categoryId
            )
        );
    });

    // 14
    await test('Filtre unite', async () => {
        const result = await request(
            'GET',
            `/products?unit_id=${unitId}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );

        assert.ok(
            result.data.data.every(
                product => product.unit_id === unitId
            )
        );
    });

    // 15
    await test('Filtre rupture de stock', async () => {
        const result = await request(
            'GET',
            `/products?stock=out&category_id=${categoryId}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );

        assert.ok(
            result.data.data.every(
                product =>
                    product.stock_quantity === '0.000'
            )
        );
    });

    // 16
    await test('Pagination', async () => {
        const result = await request(
            'GET',
            '/products?page=1&limit=1'
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.length <= 1
        );

        assert.equal(
            result.data.pagination.limit,
            1
        );
    });

    // 17
    await test('Modification produit', async () => {
        const result = await request(
            'PUT',
            `/products/${productId}`,
            {
                name: `${productName} Modifie`,
                selling_price: '2500.00',
                alert_threshold: '10.000'
            }
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.selling_price,
            '2500.00'
        );

        assert.equal(
            result.data.data.alert_threshold,
            '10.000'
        );

        assert.equal(
            result.data.data.reference,
            reference
        );
    });

    // 18
    await test('Modification reference interdite', async () => {
        const result = await request(
            'PUT',
            `/products/${productId}`,
            {
                reference: 'ART-MODIFIED'
            }
        );

        expectStatus(result, 422);
    });

    // 19
    await test('Modification directe stock interdite', async () => {
        const result = await request(
            'PUT',
            `/products/${productId}`,
            {
                stock_quantity: '100.000'
            }
        );

        expectStatus(result, 422);
    });

    // 20
    await test('Prix negatif interdit', async () => {
        const result = await request(
            'PUT',
            `/products/${productId}`,
            {
                selling_price: '-100.00'
            }
        );

        expectStatus(result, 422);
    });

    // 21
    await test('Designation invalide', async () => {
        const result = await request(
            'POST',
            '/products',
            productInput({
                name: 'A'
            })
        );

        expectStatus(result, 422);
    });

    // 22
    await test('Categorie inexistante', async () => {
        const result = await request(
            'POST',
            '/products',
            productInput({
                category_id: randomUUID()
            })
        );

        expectStatus(result, 422);
    });

    // 23
    await test('Unite inexistante', async () => {
        const result = await request(
            'POST',
            '/products',
            productInput({
                unit_id: randomUUID()
            })
        );

        expectStatus(result, 422);
    });

    // 24
    await test('Protection categorie utilisee', async () => {
        const result = await request(
            'DELETE',
            `/categories/${categoryId}`
        );

        expectStatus(result, 409);
    });

    // 25
    await test('Protection unite utilisee', async () => {
        const result = await request(
            'DELETE',
            `/units/${unitId}`
        );

        expectStatus(result, 409);
    });

    // 26
    await test('Desactivation produit', async () => {
        const result = await request(
            'PATCH',
            `/products/${productId}/status`,
            {
                is_active: false
            }
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.is_active,
            false
        );
    });

    // 27
    await test('Exclusion des produits actifs', async () => {
        const result = await request(
            'GET',
            '/products/active'
        );

        expectStatus(result, 200);

        assert.ok(
            !result.data.data.some(
                product => product.id === productId
            )
        );
    });

    // 28
    await test('Filtre produits inactifs', async () => {
        const result = await request(
            'GET',
            `/products?status=inactive&category_id=${categoryId}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );
    });

    // 29
    await test('Protection categorie produit inactif', async () => {
        const result = await request(
            'DELETE',
            `/categories/${categoryId}`
        );

        expectStatus(result, 409);
    });

    // 30
    await test('Protection unite produit inactif', async () => {
        const result = await request(
            'DELETE',
            `/units/${unitId}`
        );

        expectStatus(result, 409);
    });

    // 31
    await test('Reactivation produit', async () => {
        const result = await request(
            'PATCH',
            `/products/${productId}/status`,
            {
                is_active: true
            }
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.is_active,
            true
        );
    });

    // 32
    await test('Desactivation categorie', async () => {
        const result = await request(
            'PATCH',
            `/categories/${categoryId}/status`,
            {
                is_active: false
            }
        );

        expectStatus(result, 200);
    });

    // 33
    await test('Categorie inactive refusee', async () => {
        const result = await request(
            'POST',
            '/products',
            productInput()
        );

        expectStatus(result, 422);
    });

    // 34
    await test('Reactivation categorie', async () => {
        const result = await request(
            'PATCH',
            `/categories/${categoryId}/status`,
            {
                is_active: true
            }
        );

        expectStatus(result, 200);
    });

    // 35
    await test('Desactivation unite', async () => {
        const result = await request(
            'PATCH',
            `/units/${unitId}/status`,
            {
                is_active: false
            }
        );

        expectStatus(result, 200);
    });

    // 36
    await test('Unite inactive refusee', async () => {
        const result = await request(
            'POST',
            '/products',
            productInput()
        );

        expectStatus(result, 422);
    });

    // 37
    await test('Reactivation unite', async () => {
        const result = await request(
            'PATCH',
            `/units/${unitId}/status`,
            {
                is_active: true
            }
        );

        expectStatus(result, 200);
    });

    // 38
    await test('Identifiant invalide', async () => {
        const result = await request(
            'GET',
            '/products/invalid-id'
        );

        expectStatus(result, 422);
    });

    // 39
    await test('Produit introuvable', async () => {
        const result = await request(
            'GET',
            `/products/${randomUUID()}`
        );

        expectStatus(result, 404);
    });

    // 40
    await test('Suppression logique produit', async () => {
        const result = await request(
            'DELETE',
            `/products/${productId}`
        );

        expectStatus(result, 200);
    });

    // 41
    await test('Produit supprime inaccessible', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`
        );

        expectStatus(result, 404);
    });

    // 42
    await test('Suppression categorie liberee', async () => {
        const result = await request(
            'DELETE',
            `/categories/${categoryId}`
        );

        expectStatus(result, 200);
    });

    // 43
    await test('Suppression unite liberee', async () => {
        const result = await request(
            'DELETE',
            `/units/${unitId}`
        );

        expectStatus(result, 200);
    });

    console.log(
        `\nRESULTAT : ${passed}/43 tests reussis.`
    );

} finally {
    if (token) {
        console.log('\nNettoyage des donnees de test...');

        const resources = [
            ['products', productId],
            ['categories', categoryId],
            ['units', unitId]
        ];

        for (const [resource, id] of resources) {
            if (!id) continue;

            try {
                const current = await request(
                    'GET',
                    `/${resource}/${id}`
                );

                if (current.status === 200) {
                    const deleted = await request(
                        'DELETE',
                        `/${resource}/${id}`
                    );

                    console.log(
                        `Nettoyage ${resource}: ${deleted.status}`
                    );

                    if (deleted.status !== 200) {
                        process.exitCode = 1;
                    }
                } else if (current.status !== 404) {
                    console.error(
                        `Nettoyage impossible : ${resource}/${id}`
                    );

                    process.exitCode = 1;
                }
            } catch (error) {
                console.error(error.message);
                process.exitCode = 1;
            }
        }

        try {
            await request(
                'POST',
                '/auth/logout'
            );
        } catch (error) {
            console.error(error.message);
            process.exitCode = 1;
        }
    }
}
