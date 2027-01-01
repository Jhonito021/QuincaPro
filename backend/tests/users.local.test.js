
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const BASE_URL =
    process.env.TEST_API_URL ||
    'http://127.0.0.1:3001/api';

const ADMIN_USERNAME =
    process.env.TEST_ADMIN_USERNAME || 'admin';

const ADMIN_PASSWORD =
    process.env.TEST_ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
    throw new Error(
        'TEST_ADMIN_PASSWORD est obligatoire.'
    );
}

const username =
    `test_${randomUUID().replaceAll('-', '').slice(0, 12)}`;

const password = `Test@${randomUUID()}`;
const newPassword = `New@${randomUUID()}`;

let adminToken = null;
let cashierToken = null;
let userId = null;

const results = [];

/**
 * Envoyer une requête HTTP.
 */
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
        headers['Content-Type'] =
            'application/json';
    }

    const response = await fetch(
        `${BASE_URL}${endpoint}`,
        {
            method,
            headers,
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
            signal: AbortSignal.timeout(15000)
        }
    );

    return {
        status: response.status,
        body: await response.json()
    };
}

/**
 * Exécuter un test.
 */
async function test(name, callback) {
    try {
        await callback();

        results.push({
            test: name,
            result: 'OK'
        });

        console.log(`[OK] ${name}`);

    } catch (error) {
        results.push({
            test: name,
            result: 'ECHEC'
        });

        console.error(
            `[ECHEC] ${name}: ${error.message}`
        );

        throw error;
    }
}

try {
    await test('Connexion administrateur', async () => {
        const response = await request(
            'POST',
            '/auth/login',
            null,
            {
                username: ADMIN_USERNAME,
                password: ADMIN_PASSWORD
            }
        );

        assert.equal(response.status, 200);

        adminToken = response.body.data.token;

        assert.ok(adminToken);

        assert.equal(
            response.body.data.user.role,
            'admin'
        );
    });

    await test('Liste utilisateurs', async () => {
        const response = await request(
            'GET',
            '/users',
            adminToken
        );

        assert.equal(response.status, 200);
        assert.ok(Array.isArray(response.body.data));
        assert.ok(response.body.pagination);
    });

    await test('Statistiques utilisateurs', async () => {
        const response = await request(
            'GET',
            '/users/stats',
            adminToken
        );

        assert.equal(response.status, 200);
        assert.ok(response.body.data.total >= 1);
    });

    await test('Creation caissier', async () => {
        const response = await request(
            'POST',
            '/users',
            adminToken,
            {
                name: 'Caissier Test',
                username,
                password,
                role: 'cashier',
                is_active: true
            }
        );

        assert.equal(response.status, 201);

        userId = response.body.data.id;

        assert.ok(userId);
        assert.equal(response.body.data.role, 'cashier');
    });

    await test('Identifiant duplique refuse', async () => {
        const response = await request(
            'POST',
            '/users',
            adminToken,
            {
                name: 'Doublon Test',
                username,
                password,
                role: 'cashier'
            }
        );

        assert.equal(response.status, 409);
    });

    await test('Details utilisateur', async () => {
        const response = await request(
            'GET',
            `/users/${userId}`,
            adminToken
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.id, userId);
    });

    await test('Mot de passe non expose', async () => {
        const response = await request(
            'GET',
            `/users/${userId}`,
            adminToken
        );

        assert.equal(response.status, 200);

        assert.equal(
            Object.hasOwn(
                response.body.data,
                'password_hash'
            ),
            false
        );

        assert.equal(
            Object.hasOwn(
                response.body.data,
                'password'
            ),
            false
        );
    });

    await test('Modification utilisateur', async () => {
        const response = await request(
            'PUT',
            `/users/${userId}`,
            adminToken,
            {
                name: 'Caissier Modifie'
            }
        );

        assert.equal(response.status, 200);

        assert.equal(
            response.body.data.name,
            'Caissier Modifie'
        );
    });

    await test('Recherche utilisateur', async () => {
        const response = await request(
            'GET',
            `/users?search=${encodeURIComponent(username)}`,
            adminToken
        );

        assert.equal(response.status, 200);

        assert.ok(
            response.body.data.some(
                user => user.id === userId
            )
        );
    });

    await test('Filtre par role', async () => {
        const response = await request(
            'GET',
            '/users?role=cashier',
            adminToken
        );

        assert.equal(response.status, 200);

        assert.ok(
            response.body.data.every(
                user => user.role === 'cashier'
            )
        );
    });

    await test('Pagination', async () => {
        const response = await request(
            'GET',
            '/users?page=1&limit=1',
            adminToken
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.pagination.limit, 1);
        assert.ok(response.body.data.length <= 1);
    });

    await test('Connexion caissier', async () => {
        const response = await request(
            'POST',
            '/auth/login',
            null,
            {
                username,
                password
            }
        );

        assert.equal(response.status, 200);

        cashierToken = response.body.data.token;

        assert.ok(cashierToken);
    });

    await test('Acces utilisateurs interdit au caissier', async () => {
        const response = await request(
            'GET',
            '/users',
            cashierToken
        );

        assert.equal(response.status, 403);
    });

    await test('Desactivation utilisateur', async () => {
        const response = await request(
            'PATCH',
            `/users/${userId}/status`,
            adminToken,
            {
                is_active: false
            }
        );

        assert.equal(response.status, 200);

        assert.equal(
            response.body.data.is_active,
            false
        );
    });

    await test('Session revoquee apres desactivation', async () => {
        const response = await request(
            'GET',
            '/auth/me',
            cashierToken
        );

        assert.equal(response.status, 401);
    });

    await test('Connexion compte inactif refusee', async () => {
        const response = await request(
            'POST',
            '/auth/login',
            null,
            {
                username,
                password
            }
        );

        assert.equal(response.status, 401);
    });

    await test('Reactivation utilisateur', async () => {
        const response = await request(
            'PATCH',
            `/users/${userId}/status`,
            adminToken,
            {
                is_active: true
            }
        );

        assert.equal(response.status, 200);

        assert.equal(
            response.body.data.is_active,
            true
        );
    });

    await test('Reinitialisation mot de passe', async () => {
        const response = await request(
            'PATCH',
            `/users/${userId}/password`,
            adminToken,
            {
                password: newPassword,
                password_confirmation: newPassword
            }
        );

        assert.equal(response.status, 200);
    });

    await test('Ancien mot de passe refuse', async () => {
        const response = await request(
            'POST',
            '/auth/login',
            null,
            {
                username,
                password
            }
        );

        assert.equal(response.status, 401);
    });

    await test('Nouveau mot de passe accepte', async () => {
        const response = await request(
            'POST',
            '/auth/login',
            null,
            {
                username,
                password: newPassword
            }
        );

        assert.equal(response.status, 200);

        cashierToken = response.body.data.token;
    });

    await test('Revocation manuelle des sessions', async () => {
        const response = await request(
            'POST',
            `/users/${userId}/revoke-sessions`,
            adminToken
        );

        assert.equal(response.status, 200);

        assert.ok(
            response.body.data.revoked_sessions >= 1
        );
    });

    await test('Jeton revoque refuse', async () => {
        const response = await request(
            'GET',
            '/auth/me',
            cashierToken
        );

        assert.equal(response.status, 401);
    });

    await test('Suppression logique utilisateur', async () => {
        const response = await request(
            'DELETE',
            `/users/${userId}`,
            adminToken
        );

        assert.equal(response.status, 200);
    });

    await test('Utilisateur supprime introuvable', async () => {
        const response = await request(
            'GET',
            `/users/${userId}`,
            adminToken
        );

        assert.equal(response.status, 404);
    });

} catch {
    process.exitCode = 1;

} finally {
    // Nettoyage en cas d'échec intermédiaire.
    if (adminToken && userId) {
        try {
            const cleanup = await request(
                'DELETE',
                `/users/${userId}`,
                adminToken
            );

            if (![200, 404].includes(cleanup.status)) {
                throw new Error(
                    `HTTP ${cleanup.status}`
                );
            }
        } catch (error) {
            console.error(
                'Nettoyage incomplet :',
                userId,
                error.message
            );

            process.exitCode = 1;
        }
    }

    if (adminToken) {
        try {
            await request(
                'POST',
                '/auth/logout',
                adminToken,
                {}
            );
        } catch {
            console.warn('Deconnexion non confirmee.');
        }
    }

    console.table(results);

    const passed = results.filter(
        item => item.result === 'OK'
    ).length;

    console.log(
        `${passed}/24 tests valides`
    );

    if (passed !== 24) {
        process.exitCode = 1;
    }
}
