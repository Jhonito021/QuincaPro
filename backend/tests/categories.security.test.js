
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const BASE_URL =
    process.env.TEST_API_URL ||
    'http://127.0.0.1:3001/api';

const ADMIN_USERNAME =
    process.env.TEST_ADMIN_USERNAME || 'admin';

const ADMIN_PASSWORD =
    process.env.TEST_ADMIN_PASSWORD;

const suffix = randomUUID().slice(0, 8);

const cashierUsername = `test.cat.${suffix}`;
const cashierPassword = `Test@Qp2027-${suffix}`;

let adminToken;
let cashierToken;
let cashierId;
let categoryId;

async function request(
    method,
    endpoint,
    token = null,
    body = undefined
) {
    const headers = {
        Accept: 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(
        `${BASE_URL}${endpoint}`,
        {
            method,
            headers,
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
            signal: AbortSignal.timeout(10000)
        }
    );

    const data = await response.json();

    return {
        status: response.status,
        data
    };
}

test('Sécurité des catégories', async (t) => {
    assert.ok(
        ADMIN_PASSWORD,
        'TEST_ADMIN_PASSWORD est obligatoire.'
    );

    try {
        await t.test('01 - Connexion administrateur', async () => {
            const result = await request(
                'POST',
                '/auth/login',
                null,
                {
                    username: ADMIN_USERNAME,
                    password: ADMIN_PASSWORD
                }
            );

            assert.equal(result.status, 200);

            adminToken = result.data.data.token;

            assert.ok(adminToken);
        });

        assert.ok(adminToken);

        await t.test('02 - Création du caissier de test', async () => {
            const result = await request(
                'POST',
                '/users',
                adminToken,
                {
                    name: 'Caissier Test Catégories',
                    username: cashierUsername,
                    password: cashierPassword,
                    password_confirmation: cashierPassword,
                    role: 'cashier'
                }
            );

            assert.equal(result.status, 201);

            cashierId = result.data.data.id;

            assert.ok(cashierId);
        });

        assert.ok(cashierId);

        await t.test('03 - Connexion du caissier', async () => {
            const result = await request(
                'POST',
                '/auth/login',
                null,
                {
                    username: cashierUsername,
                    password: cashierPassword
                }
            );

            assert.equal(result.status, 200);

            cashierToken = result.data.data.token;

            assert.ok(cashierToken);
        });

        assert.ok(cashierToken);

        await t.test('04 - Création catégorie administrateur', async () => {
            const result = await request(
                'POST',
                '/categories',
                adminToken,
                {
                    name: `Catégorie sécurité ${suffix}`,
                    description: 'Test de sécurité'
                }
            );

            assert.equal(result.status, 201);

            categoryId = result.data.data.id;

            assert.ok(categoryId);
        });

        assert.ok(categoryId);

        const anonymousRoutes = [
            ['GET', '/categories'],
            ['GET', '/categories/active'],
            ['GET', '/categories/stats'],
            ['GET', `/categories/${categoryId}`],
            ['POST', '/categories', {
                name: 'Création interdite'
            }],
            ['PUT', `/categories/${categoryId}`, {
                name: 'Modification interdite'
            }],
            ['PATCH', `/categories/${categoryId}/status`, {
                is_active: false
            }],
            ['DELETE', `/categories/${categoryId}`]
        ];

        for (const [index, route] of anonymousRoutes.entries()) {
            const [method, endpoint, body] = route;

            await t.test(
                `${index + 5} - Anonyme ${method} ${endpoint}`,
                async () => {
                    const result = await request(
                        method,
                        endpoint,
                        null,
                        body
                    );

                    assert.equal(result.status, 401);
                }
            );
        }

        await t.test('13 - Jeton invalide', async () => {
            const result = await request(
                'GET',
                '/categories',
                'a'.repeat(64)
            );

            assert.equal(result.status, 401);
        });

        const cashierReadRoutes = [
            '/categories',
            '/categories/active',
            `/categories/${categoryId}`
        ];

        for (const [index, endpoint] of cashierReadRoutes.entries()) {
            await t.test(
                `${index + 14} - Lecture caissier ${endpoint}`,
                async () => {
                    const result = await request(
                        'GET',
                        endpoint,
                        cashierToken
                    );

                    assert.equal(result.status, 200);
                }
            );
        }

        const forbiddenRoutes = [
            ['GET', '/categories/stats'],
            ['POST', '/categories', {
                name: `Interdite ${suffix}`
            }],
            ['PUT', `/categories/${categoryId}`, {
                name: 'Modification interdite'
            }],
            ['PATCH', `/categories/${categoryId}/status`, {
                is_active: false
            }],
            ['DELETE', `/categories/${categoryId}`]
        ];

        for (const [index, route] of forbiddenRoutes.entries()) {
            const [method, endpoint, body] = route;

            await t.test(
                `${index + 17} - Interdiction caissier ${method} ${endpoint}`,
                async () => {
                    const result = await request(
                        method,
                        endpoint,
                        cashierToken,
                        body
                    );

                    assert.equal(result.status, 403);
                }
            );
        }

        await t.test('22 - Identifiant invalide', async () => {
            const result = await request(
                'GET',
                '/categories/invalid-id',
                adminToken
            );

            assert.equal(result.status, 422);
        });

        await t.test('23 - Catégorie inexistante', async () => {
            const result = await request(
                'GET',
                `/categories/${randomUUID()}`,
                adminToken
            );

            assert.equal(result.status, 404);
        });

        await t.test('24 - Intégrité de la catégorie', async () => {
            const result = await request(
                'GET',
                `/categories/${categoryId}`,
                adminToken
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.data.name,
                `Catégorie sécurité ${suffix}`
            );

            assert.equal(
                result.data.data.description,
                'Test de sécurité'
            );

            assert.equal(
                result.data.data.is_active,
                true
            );
        });

    } finally {
        if (adminToken && categoryId) {
            const result = await request(
                'DELETE',
                `/categories/${categoryId}`,
                adminToken
            );

            assert.ok(
                [200, 404].includes(result.status),
                'Nettoyage catégorie impossible.'
            );
        }

        if (cashierToken) {
            await request(
                'POST',
                '/auth/logout',
                cashierToken
            );
        }

        if (adminToken && cashierId) {
            const result = await request(
                'DELETE',
                `/users/${cashierId}`,
                adminToken
            );

            assert.ok(
                [200, 404].includes(result.status),
                'Nettoyage caissier impossible.'
            );
        }

        if (adminToken) {
            await request(
                'POST',
                '/auth/logout',
                adminToken
            );
        }
    }
});
