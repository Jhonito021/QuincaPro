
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

const name = `Test categorie ${suffix}`;
const updatedName = `Test modifie ${suffix}`;

let token = null;
let categoryId = null;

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

function requireCategoryId() {
    assert.ok(categoryId, 'Categorie de test absente.');
    return categoryId;
}

console.log(`\n=== CATEGORIES : ${BASE_URL} ===\n`);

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

    await test('02 - Liste des categories', async () => {
        const result = await request('GET', '/categories');

        expectStatus(result, 200);
        assert.ok(Array.isArray(result.data.data));
        assert.ok(result.data.pagination);
    });

    await test('03 - Statistiques', async () => {
        const result = await request('GET', '/categories/stats');

        expectStatus(result, 200);

        const stats = result.data.data;

        assert.equal(typeof stats.total, 'number');
        assert.equal(stats.total, stats.active + stats.inactive);
    });

    await test('04 - Creation valide', async () => {
        const result = await request('POST', '/categories', {
            name,
            description: 'Categorie temporaire de test'
        });

        expectStatus(result, 201);

        categoryId = result.data.data.id;

        assert.ok(categoryId);
        assert.equal(result.data.data.name, name);
        assert.equal(result.data.data.is_active, true);
    });

    await test('05 - Nom en double', async () => {
        const result = await request('POST', '/categories', {
            name
        });

        expectStatus(result, 409);
    });

    await test('06 - Doublon sans distinction de casse', async () => {
        const result = await request('POST', '/categories', {
            name: name.toUpperCase()
        });

        expectStatus(result, 409);
    });

    await test('07 - Consultation par ID', async () => {
        const result = await request(
            'GET',
            `/categories/${requireCategoryId()}`
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.id, categoryId);
    });

    await test('08 - Recherche', async () => {
        const result = await request(
            'GET',
            `/categories?search=${encodeURIComponent(suffix)}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === categoryId)
        );
    });

    await test('09 - Pagination', async () => {
        const result = await request(
            'GET',
            '/categories?page=1&limit=1'
        );

        expectStatus(result, 200);
        assert.equal(result.data.pagination.page, 1);
        assert.equal(result.data.pagination.limit, 1);
        assert.ok(result.data.data.length <= 1);
    });

    await test('10 - Modification', async () => {
        const result = await request(
            'PUT',
            `/categories/${requireCategoryId()}`,
            {
                name: updatedName,
                description: 'Description modifiee'
            }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.name, updatedName);
        assert.equal(
            result.data.data.description,
            'Description modifiee'
        );
    });

    await test('11 - Modification partielle', async () => {
        const result = await request(
            'PUT',
            `/categories/${requireCategoryId()}`,
            { description: null }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.name, updatedName);
        assert.equal(result.data.data.description, null);
    });

    await test('12 - Liste active', async () => {
        const result = await request(
            'GET',
            '/categories/active'
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === categoryId)
        );
    });

    await test('13 - Desactivation', async () => {
        const result = await request(
            'PATCH',
            `/categories/${requireCategoryId()}/status`,
            { is_active: false }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.is_active, false);
    });

    await test('14 - Exclusion de la liste active', async () => {
        const result = await request(
            'GET',
            '/categories/active'
        );

        expectStatus(result, 200);

        assert.ok(
            !result.data.data.some(item => item.id === categoryId)
        );
    });

    await test('15 - Filtre inactif', async () => {
        const result = await request(
            'GET',
            `/categories?status=inactive&search=${suffix}`
        );

        expectStatus(result, 200);

        assert.ok(
            result.data.data.some(item => item.id === categoryId)
        );
    });

    await test('16 - Reactivation', async () => {
        const result = await request(
            'PATCH',
            `/categories/${requireCategoryId()}/status`,
            { is_active: true }
        );

        expectStatus(result, 200);
        assert.equal(result.data.data.is_active, true);
    });

    await test('17 - Creation invalide', async () => {
        const result = await request(
            'POST',
            '/categories',
            { name: '' }
        );

        expectStatus(result, 422);
    });

    await test('18 - Description trop longue', async () => {
        const result = await request(
            'POST',
            '/categories',
            {
                name: `Invalide ${suffix}`,
                description: 'a'.repeat(501)
            }
        );

        expectStatus(result, 422);
    });

    await test('19 - Modification invalide', async () => {
        const result = await request(
            'PUT',
            `/categories/${requireCategoryId()}`,
            {}
        );

        expectStatus(result, 422);
    });

    await test('20 - Statut invalide', async () => {
        const result = await request(
            'PATCH',
            `/categories/${requireCategoryId()}/status`,
            { is_active: 'true' }
        );

        expectStatus(result, 422);
    });

    await test('21 - UUID invalide', async () => {
        const result = await request(
            'GET',
            '/categories/invalide'
        );

        expectStatus(result, 422);
    });

    await test('22 - Categorie inexistante', async () => {
        const result = await request(
            'GET',
            `/categories/${randomUUID()}`
        );

        expectStatus(result, 404);
    });

    await test('23 - Suppression logique', async () => {
        const result = await request(
            'DELETE',
            `/categories/${requireCategoryId()}`
        );

        expectStatus(result, 200);
    });

    await test('24 - Consultation apres suppression', async () => {
        const result = await request(
            'GET',
            `/categories/${requireCategoryId()}`
        );

        expectStatus(result, 404);
    });

} catch (error) {
    console.error(error.stack);

} finally {
    if (token && categoryId) {
        try {
            const result = await request(
                'GET',
                `/categories/${categoryId}`
            );

            if (result.status === 200) {
                await request(
                    'DELETE',
                    `/categories/${categoryId}`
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
