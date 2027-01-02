
process.env.TEST_API_URL =
    process.env.TEST_REMOTE_API_URL ||
    'http://127.0.0.1:3002/api';

await import('./categories.local.test.js');
