
import mysql from 'mysql2/promise';
import env from './remote-env.js';

// Création du pool de connexions MySQL
const pool = mysql.createPool({
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    database: env.MYSQL_DATABASE,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,

    waitForConnections: true,
    connectionLimit: env.MYSQL_CONNECTION_LIMIT,
    queueLimit: 0,

    charset: 'utf8mb4',
    timezone: 'Z',
    dateStrings: true,

    enableKeepAlive: true,
    keepAliveInitialDelay: 0,

    connectTimeout: 10000
});

// Vérification de la connexion
export async function testConnection() {
    let connection;

    try {
        connection = await pool.getConnection();

        await connection.ping();

        console.log('[MySQL] Base de données connectée.');
        console.log(`[MySQL] Hôte : ${env.MYSQL_HOST}`);
        console.log(`[MySQL] Base : ${env.MYSQL_DATABASE}`);

        return true;

    } catch (error) {
        console.error('[MySQL] Erreur :', error.message);

        throw error;

    } finally {
        if (connection) {
            connection.release();
        }
    }
}

// Fermeture du pool
export async function closePool() {
    await pool.end();

    console.log('[MySQL] Connexions fermées.');
}

export default pool;
