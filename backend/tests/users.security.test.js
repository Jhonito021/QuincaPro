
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

let adminToken = null;
let cashierToken = null;
let adminId = null;
let cashierId = null;

const results = [];

const username =
    `sec_${randomUUID().replaceAll('-', '').slice(0, 12)}`;

const password = `Test@${randomUUID()}`;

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

async function test(
    name,
    method,
    endpoint,
    token,
    body,
    expectedStatus
) {
    try {
        const response = await request(
            method,
            endpoint,
            token,
            body
        );

        assert.equal(
            response.status,
            expectedStatus
        );

        results.push({
            test: name,
            attendu: expectedStatus,
            obtenu: response.status,
            result: 'OK'
        });

        console.log(`[OK] ${name}`);

    } catch (error) {
        results.push({
            test: name,
            attendu: expectedStatus,
            result: 'ECHEC'
        });

        console.error(
            `[ECHEC] ${name}: ${error.message}`
        );

        process.exitCode = 1;
    }
}

try {
    // Connexion administrateur.
    const login = await request(
        'POST',
        '/auth/login',
        null,
        {
            username: ADMIN_USERNAME,
            password: ADMIN_PASSWORD
        }
    );

    assert.equal(login.status, 200);

    adminToken = login.body.data.token;
    adminId = login.body.data.user.id;

    // Création d'un caissier temporaire.
    const creation = await request(
        'POST',
        '/users',
        adminToken,
        {
            name: 'Caissier Securite',
            username,
            password,
            role: 'cashier'
        }
    );

    assert.equal(creation.status, 201);

    cashierId = creation.body.data.id;

    // Connexion caissier.
    const cashierLogin = await request(
        'POST',
        '/auth/login',
        null,
        {
            username,
            password
        }
    );

    assert.equal(cashierLogin.status, 200);

    cashierToken = cashierLogin.body.data.token;

    // Tests anonymes.
    await test(
        'Liste sans authentification',
        'GET', '/users',
        null, undefined, 401
    );

    await test(
        'Creation sans authentification',
        'POST', '/users',
        null, {}, 401
    );

    await test(
        'Jeton invalide',
        'GET', '/users',
        'invalid-token', undefined, 401
    );

    // Tests des permissions caissier.
    await test(
        'Caissier - liste utilisateurs',
        'GET', '/users',
        cashierToken, undefined, 403
    );

    await test(
        'Caissier - statistiques',
        'GET', '/users/stats',
        cashierToken, undefined, 403
    );

    await test(
        'Caissier - details administrateur',
        'GET', `/users/${adminId}`,
        cashierToken, undefined, 403
    );

    await test(
        'Caissier - creation utilisateur',
        'POST', '/users',
        cashierToken, {}, 403
    );

    await test(
        'Caissier - elevation de privileges',
        'PUT', `/users/${cashierId}`,
        cashierToken,
        { role: 'admin' },
        403
    );

    await test(
        'Caissier - changement statut',
        'PATCH', `/users/${adminId}/status`,
        cashierToken,
        { is_active: false },
        403
    );

    await test(
        'Caissier - changement mot de passe',
        'PATCH', `/users/${adminId}/password`,
        cashierToken, {}, 403
    );

    await test(
        'Caissier - revocation sessions',
        'POST', `/users/${adminId}/revoke-sessions`,
        cashierToken, undefined, 403
    );

    await test(
        'Caissier - suppression administrateur',
        'DELETE', `/users/${adminId}`,
        cashierToken, undefined, 403
    );

    // Protection administrateur.
    await test(
        'Auto-desactivation administrateur',
        'PATCH', `/users/${adminId}/status`,
        adminToken,
        { is_active: false },
        403
    );

    await test(
        'Auto-retrogradation administrateur',
        'PUT', `/users/${adminId}`,
        adminToken,
        { role: 'cashier' },
        403
    );

    await test(
        'Auto-suppression administrateur',
        'DELETE', `/users/${adminId}`,
        adminToken, undefined, 403
    );

    // Validation des données.
    await test(
        'Creation avec donnees vides',
        'POST', '/users',
        adminToken, {}, 422
    );

    await test(
        'Role inconnu',
        'PUT', `/users/${cashierId}`,
        adminToken,
        { role: 'superadmin' },
        422
    );

    await test(
        'Modification directe du hash',
        'PUT', `/users/${cashierId}`,
        adminToken,
        { password_hash: 'invalid' },
        422
    );

    await test(
        'Statut invalide',
        'PATCH', `/users/${cashierId}/status`,
        adminToken,
        { is_active: 'false' },
        422
    );

    await test(
        'Confirmation mot de passe incorrecte',
        'PATCH', `/users/${cashierId}/password`,
        adminToken,
        {
            password: 'Test@123456',
            password_confirmation: 'Incorrect'
        },
        422
    );

    await test(
        'Identifiant UUID invalide',
        'GET', '/users/invalid-id',
        adminToken, undefined, 422
    );

    await test(
        'Pagination negative',
        'GET', '/users?page=-1',
        adminToken, undefined, 422
    );

    await test(
        'Limite excessive',
        'GET', '/users?limit=10000',
        adminToken, undefined, 422
    );

    await test(
        'Utilisateur inexistant',
        'GET', `/users/${randomUUID()}`,
        adminToken, undefined, 404
    );

    // Vérifier que le compte administrateur
    // est toujours actif et administrateur.
    const adminCheck = await request(
        'GET',
        '/auth/me',
        adminToken
    );

    assert.equal(adminCheck.status, 200);
    assert.equal(adminCheck.body.data.role, 'admin');
    assert.equal(adminCheck.body.data.is_active, true);

} catch (error) {
    console.error(error.message);

    process.exitCode = 1;

} finally {
    if (adminToken && cashierId) {
        try {
            const cleanup = await request(
                'DELETE',
                `/users/${cashierId}`,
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
                cashierId,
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
        `${passed}/24 tests de securite valides`
    );

    if (passed !== 24) {
        process.exitCode = 1;
    }
}
