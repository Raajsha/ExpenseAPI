
import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    max: 10,

    idleTimeoutMillis: 30000,

    connectionTimeoutMillis: 5000
});

// Handle unexpected errors on idle database connections.
pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL pool error:', error.message);
});

// Verify database connectivity.
export const connectDatabase = async () => {
    let client;

    try {
        client = await pool.connect();

        const result = await client.query('SELECT NOW()');

        console.log('PostgreSQL connected successfully.');
        // console.log('Database time:', result.rows[0].now);

    } catch (error) {
        console.error('PostgreSQL connection failed:', error.message);
        throw error;

    } finally {
        client?.release();
    }
};

// Export the shared pool for database queries.
export default pool;

// Gracefully close database connections.
export const closeDatabase = async () => {
    await pool.end();
    console.log('PostgreSQL connection pool closed.');
};
