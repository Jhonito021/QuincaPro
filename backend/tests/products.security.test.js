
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

const suffix = randomUUID().slice(0, 8);

const cashierUsername = `test.prod.${suffix}`;
const cashierPassword = `Test@${randomUUID()}`;

let adminToken = null;
let cashierToken = null;

let cashierId = null;
let categoryId = null;
let unitId = null;
let productId = null;

let passed = 0;

async function request(
    method,
    path,
    token = null,
    body = undefined
) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
        `${BASE_URL}${path}`,
        {
            method,
            headers,
            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {})
        }
    );

    return {
        status: response.status,
        data: await response.json()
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

function assertHiddenPurchasePrice(product) {
    assert.equal(
        Object.hasOwn(product, 'purchase_price'),
        false
    );

    assert.ok(
        Object.hasOwn(product, 'selling_price')
    );
}

try {
    await test('Connexion administrateur', async () => {
        const result = await request(
            'POST',
            '/auth/login',
            null,
            {
                username: USERNAME,
                password: PASSWORD
            }
        );

        expectStatus(result, 200);

        adminToken = result.data.data.token;
        assert.ok(adminToken);
    });

    await test('Creation caissier temporaire', async () => {
        const result = await request(
            'POST',
            '/users',
            adminToken,
            {
                name: `Caissier Test ${suffix}`,
                username: cashierUsername,
                password: cashierPassword,
                role: 'cashier',
                is_active: true
            }
        );

        expectStatus(result, 201);

        cashierId = result.data.data.id;
        assert.ok(cashierId);
    });

    await test('Connexion caissier', async () => {
        const result = await request(
            'POST',
            '/auth/login',
            null,
            {
                username: cashierUsername,
                password: cashierPassword
            }
        );

        expectStatus(result, 200);

        cashierToken = result.data.data.token;
        assert.ok(cashierToken);
    });

    await test('Creation categorie temporaire', async () => {
        const result = await request(
            'POST',
            '/categories',
            adminToken,
            {
                name: `Securite ${suffix}`,
                is_active: true
            }
        );

        expectStatus(result, 201);

        categoryId = result.data.data.id;
    });

    await test('Creation unite temporaire', async () => {
        const result = await request(
            'POST',
            '/units',
            adminToken,
            {
                name: `Securite ${suffix}`,
                symbol: `s-${suffix}`,
                is_active: true
            }
        );

        expectStatus(result, 201);

        unitId = result.data.data.id;
    });

    const productInput = {
        name: `Produit Securite ${suffix}`,
        category_id: categoryId,
        unit_id: unitId,
        purchase_price: '1000.00',
        selling_price: '1500.00',
        alert_threshold: '5.000',
        is_active: true
    };

    await test('Creation produit temporaire', async () => {
        const result = await request(
            'POST',
            '/products',
            adminToken,
            productInput
        );

        expectStatus(result, 201);

        productId = result.data.data.id;
        assert.ok(productId);
    });

    const routes = [
        ['GET', '/products'],
        ['GET', '/products/active'],
        ['GET', '/products/stats'],
        ['GET', `/products/${productId}`],
        ['POST', '/products', productInput],
        ['PUT', `/products/${productId}`, {
            selling_price: '2000.00'
        }],
        ['PATCH', `/products/${productId}/status`, {
            is_active: false
        }],
        ['DELETE', `/products/${productId}`]
    ];

    for (const [method, path, body] of routes) {
        await test(
            `Anonyme : ${method} ${path}`,
            async () => {
                const result = await request(
                    method,
                    path,
                    null,
                    body
                );

                expectStatus(result, 401);
            }
        );
    }

    await test('Token invalide refuse', async () => {
        const result = await request(
            'GET',
            '/products',
            'token-invalide'
        );

        expectStatus(result, 401);
    });

    await test('Caissier : liste des produits', async () => {
        const result = await request(
            'GET',
            `/products?category_id=${categoryId}`,
            cashierToken
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );

        for (const product of result.data.data) {
            assertHiddenPurchasePrice(product);
        }
    });

    await test('Caissier : produits actifs', async () => {
        const result = await request(
            'GET',
            '/products/active',
            cashierToken
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(
                product => product.id === productId
            )
        );

        for (const product of result.data.data) {
            assertHiddenPurchasePrice(product);
        }
    });

    await test('Caissier : detail produit', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`,
            cashierToken
        );

        expectStatus(result, 200);

        assertHiddenPurchasePrice(
            result.data.data
        );
    });

    const forbiddenRoutes = [
        ['GET', '/products/stats'],
        ['POST', '/products', productInput],
        ['PUT', `/products/${productId}`, {
            selling_price: '9999.00'
        }],
        ['PATCH', `/products/${productId}/status`, {
            is_active: false
        }],
        ['DELETE', `/products/${productId}`]
    ];

    for (const [method, path, body] of forbiddenRoutes) {
        await test(
            `Caissier interdit : ${method} ${path}`,
            async () => {
                const result = await request(
                    method,
                    path,
                    cashierToken,
                    body
                );

                expectStatus(result, 403);
            }
        );
    }

    await test('Prix achat visible administrateur', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`,
            adminToken
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.purchase_price,
            '1000.00'
        );
    });

    await test('Produit non modifie par le caissier', async () => {
        const result = await request(
            'GET',
            `/products/${productId}`,
            adminToken
        );

        expectStatus(result, 200);

        assert.equal(
            result.data.data.selling_price,
            '1500.00'
        );

        assert.equal(
            result.data.data.is_active,
            true
        );
    });

    await test('Deconnexion caissier', async () => {
        const result = await request(
            'POST',
            '/auth/logout',
            cashierToken
        );

        expectStatus(result, 200);
    });

    await test('Token revoque refuse', async () => {
        const result = await request(
            'GET',
            '/products',
            cashierToken
        );

        expectStatus(result, 401);
    });

    cashierToken = null;

    console.log(
        `\nRESULTAT : ${passed}/27 tests reussis.`
    );

} finally {
    if (cashierToken) {
        try {
            await request(
                'POST',
                '/auth/logout',
                cashierToken
            );
        } catch {
            process.exitCode = 1;
        }
    }

    if (adminToken) {
        const resources = [
            ['products', productId],
            ['categories', categoryId],
            ['units', unitId],
            ['users', cashierId]
        ];

        for (const [resource, id] of resources) {
            if (!id) continue;

            try {
                const result = await request(
                    'DELETE',
                    `/${resource}/${id}`,
                    adminToken
                );

                if (![200, 404].includes(result.status)) {
                    console.error(
                        'Nettoyage impossible :',
                        resource,
                        id,
                        result.status
                    );

                    process.exitCode = 1;
                }
            } catch (error) {
                console.error(error.message);
                process.exitCode = 1;
            }
        }

        try {
            const result = await request(
                'POST',
                '/auth/logout',
                adminToken
            );

            expectStatus(result, 200);
        } catch {
            process.exitCode = 1;
        }
    }
}
