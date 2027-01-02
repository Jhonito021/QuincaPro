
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
    console.error('TEST_ADMIN_PASSWORD est obligatoire.');
    process.exit(1);
}

const suffix = randomUUID().slice(0, 8);

const name = `Test unite ${suffix}`;
const symbol = `u${suffix}`;

const updatedName = `Unite modifiee ${suffix}`;
const updatedSymbol = `m${suffix}`;

let token = null;
let unitId = null;

let passed = 0;
let failed = 0;

async function request(method, path, body, authenticated = true) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (authenticated && token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body === undefined
            ? undefined
            : JSON.stringify(body),
        signal: AbortSignal.timeout(15000)
    });

    return {
        status: response.status,
        data: await response.json()
    };
}

async function test(label, callback) {
    try {
        await callback();
        passed++;
        console.log(`[OK] ${label}`);
    } catch (error) {
        failed++;
        console.error(`[ECHEC] ${label}`);
        console.error(error.stack);
    }
}

function expectStatus(result, status) {
    assert.equal(
        result.status,
        status,
        JSON.stringify(result.data)
    );

    assert.equal(
        result.data.success,
        status < 400
    );
}

function requireUnitId() {
    assert.ok(unitId, 'Unite de test absente.');
    return unitId;
}

console.log(`\n=== UNITES : ${BASE_URL} ===\n`);

try {
    await test('01 - Connexion administrateur', async () => {
        const result = await request(
            'POST',
            '/auth/login',
            {
                username: ADMIN_USERNAME,
                password: ADMIN_PASSWORD
            },
            false
        );

        expectStatus(result, 200);

        token = result.data.data.token;

        assert.ok(token);
    });

    if (!token) {
        throw new Error('Authentification impossible.');
    }

    await test('02 - Liste des unites', async () => {
        const result = await request('GET', '/units');

        expectStatus(result, 200);
        assert.ok(Array.isArray(result.data.data));
        assert.ok(result.data.pagination);
    });

    await test('03 - Statistiques', async () => {
        const result = await request('GET', '/units/stats');

        expectStatus(result, 200);

        const stats = result.data.data;

        assert.equal(typeof stats.total, 'number');
        assert.equal(stats.total, stats.active + stats.inactive);
    });

    await test('04 - Creation valide', async () => {
        const result = await request('POST', '/units', {
            name,
            symbol
        });

        expectStatus(result, 201);

        unitId = result.data.data.id;

        assert.ok(unitId);
        assert.equal(result.data.data.name, name);
        assert.equal(result.data.data.symbol, symbol);
        assert.equal(result.data.data.is_active, true);
    });

    await test('05 - Nom en double', async () => {
        const result = await request('POST', '/units', {
            name,
            symbol: `x${suffix}`
        });

        expectStatus(result, 409);
    });

    await test('06 - Symbole en double', async () => {
        const result = await request('POST', '/units', {
            name: `Autre unite ${suffix}`,
            symbol
        });

        expectStatus(result, 409);
    });

    await test('07 - Consultation par ID', async () => {
        const result = await request(
            'GET',
            `/units/${requireUnitId()}`
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.id, unitId);
    });

    await test('08 - Recherche par nom', async () => {
        const result = await request(
            'GET',
            `/units?search=${encodeURIComponent(name)}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === unitId)
        );
    });

    await test('09 - Recherche par symbole', async () => {
        const result = await request(
            'GET',
            `/units?search=${encodeURIComponent(symbol)}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === unitId)
        );
    });

    await test('10 - Pagination', async () => {
        const result = await request(
            'GET',
            '/units?page=1&limit=1'
        );

        expectStatus(result, 200);
        assert.equal(result.data.pagination.page, 1);
        assert.equal(result.data.pagination.limit, 1);
        assert.ok(result.data.data.length <= 1);
    });

    await test('11 - Modification', async () => {
        const result = await request(
            'PUT',
            `/units/${requireUnitId()}`,
            {
                name: updatedName,
                symbol: updatedSymbol
            }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.name, updatedName);
        assert.equal(result.data.data.symbol, updatedSymbol);
    });

    await test('12 - Modification partielle', async () => {
        const result = await request(
            'PUT',
            `/units/${requireUnitId()}`,
            { name }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.name, name);
        assert.equal(result.data.data.symbol, updatedSymbol);
    });

    await test('13 - Liste active', async () => {
        const result = await request('GET', '/units/active');

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === unitId)
        );
    });

    await test('14 - Desactivation', async () => {
        const result = await request(
            'PATCH',
            `/units/${requireUnitId()}/status`,
            { is_active: false }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.is_active, false);
    });

    await test('15 - Exclusion de la liste active', async () => {
        const result = await request('GET', '/units/active');

        expectStatus(result, 200);

        assert.ok(
            !result.data.data.some(item => item.id === unitId)
        );
    });

    await test('16 - Filtre inactif', async () => {
        const result = await request(
            'GET',
            `/units?status=inactive&search=${suffix}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === unitId)
        );
    });

    await test('17 - Reactivation', async () => {
        const result = await request(
            'PATCH',
            `/units/${requireUnitId()}/status`,
            { is_active: true }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.is_active, true);
    });

    await test('18 - Nom invalide', async () => {
        const result = await request('POST', '/units', {
            name: '',
            symbol: `z${suffix}`
        });

        expectStatus(result, 422);
    });

    await test('19 - Symbole invalide', async () => {
        const result = await request('POST', '/units', {
            name: `Invalide ${suffix}`,
            symbol: 'a b'
        });

        expectStatus(result, 422);
    });

    await test('20 - Modification invalide', async () => {
        const result = await request(
            'PUT',
            `/units/${requireUnitId()}`,
            {}
        );

        expectStatus(result, 422);
    });

    await test('21 - Statut invalide', async () => {
        const result = await request(
            'PATCH',
            `/units/${requireUnitId()}/status`,
            { is_active: 'false' }
        );

        expectStatus(result, 422);
    });

    await test('22 - UUID invalide', async () => {
        const result = await request(
            'GET',
            '/units/invalide'
        );

        expectStatus(result, 422);
    });

    await test('23 - Suppression logique', async () => {
        const result = await request(
            'DELETE',
            `/units/${requireUnitId()}`
        );

        expectStatus(result, 200);
    });

    await test('24 - Consultation apres suppression', async () => {
        const result = await request(
            'GET',
            `/units/${requireUnitId()}`
        );

        expectStatus(result, 404);
    });

} catch (error) {
    console.error(error.stack);

} finally {
    if (token && unitId) {
        try {
            const result = await request(
                'GET',
                `/units/${unitId}`
            );

            if (result.status === 200) {
                await request(
                    'DELETE',
                    `/units/${unitId}`
                );
            }
        } catch (error) {
            console.warn('Nettoyage :', error.message);
        }
    }

    if (token) {
        try {
            await request('POST', '/auth/logout');
        } catch (error) {
            console.warn('Deconnexion :', error.message);
        }
    }
}

console.log('\n========================');
console.log(`Tests reussis : ${passed}`);
console.log(`Tests echoues : ${failed}`);
console.log(`Resultat : ${passed}/24`);
console.log('========================');

process.exitCode =
    failed > 0 || passed !== 24 ? 1 : 0;
