
/**
 * QuincaPro
 * Tests utilisateurs du serveur distant MySQL.
 *
 * Réutilisation du scénario de test commun.
 */

process.env.TEST_API_URL =
    'http://127.0.0.1:3002/api';

console.log('================================');
console.log('QuincaPro - Tests MySQL');
console.log('================================');

await import('./users.local.test.js');
