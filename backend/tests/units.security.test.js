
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

const cashierUsername = `test.unit.${suffix}`;
const cashierPassword = `Test@Qp2027-${suffix}`;

let adminToken;
let cashierToken;
let cashierId;
let unitId;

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

test('Sécurité des unités', async (t) => {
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
                    name: 'Caissier Test Unités',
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

        await t.test('04 - Création unité administrateur', async () => {
            const result = await request(
                'POST',
                '/units',
                adminToken,
                {
                    name: `Unité sécurité ${suffix}`,
                    symbol: `u${suffix}`
                }
            );

            assert.equal(result.status, 201);

            unitId = result.data.data.id;

            assert.ok(unitId);
        });

        assert.ok(unitId);

        const anonymousRoutes = [
            ['GET', '/units'],
            ['GET', '/units/active'],
            ['GET', '/units/stats'],
            ['GET', `/units/${unitId}`],
            ['POST', '/units', {
                name: 'Unité interdite',
                symbol: 'interdit'
            }],
            ['PUT', `/units/${unitId}`, {
                name: 'Modification interdite'
            }],
            ['PATCH', `/units/${unitId}/status`, {
                is_active: false
            }],
            ['DELETE', `/units/${unitId}`]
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
                '/units',
                'a'.repeat(64)
            );

            assert.equal(result.status, 401);
        });

        const cashierReadRoutes = [
            '/units',
            '/units/active',
            `/units/${unitId}`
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
            ['GET', '/units/stats'],
            ['POST', '/units', {
                name: `Interdite ${suffix}`,
                symbol: `x${suffix}`
            }],
            ['PUT', `/units/${unitId}`, {
                name: 'Modification interdite',
                symbol: 'modifie'
            }],
            ['PATCH', `/units/${unitId}/status`, {
                is_active: false
            }],
            ['DELETE', `/units/${unitId}`]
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
                '/units/invalid-id',
                adminToken
            );

            assert.equal(result.status, 422);
        });

        await t.test('23 - Unité inexistante', async () => {
            const result = await request(
                'GET',
                `/units/${randomUUID()}`,
                adminToken
            );

            assert.equal(result.status, 404);
        });

        await t.test('24 - Intégrité de l’unité', async () => {
            const result = await request(
                'GET',
                `/units/${unitId}`,
                adminToken
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.data.name,
                `Unité sécurité ${suffix}`
            );

            assert.equal(
                result.data.data.symbol,
                `u${suffix}`
            );

            assert.equal(
                result.data.data.is_active,
                true
            );
        });

    } finally {
        if (adminToken && unitId) {
            const result = await request(
                'DELETE',
                `/units/${unitId}`,
                adminToken
            );

            assert.ok(
                [200, 404].includes(result.status),
                'Nettoyage unité impossible.'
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
