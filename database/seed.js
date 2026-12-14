
import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

const seedDatabase = async () => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Create synthetic account passwords.
        const rajPassword = await bcrypt.hash('Raj@12345', 12);
        const alexPassword = await bcrypt.hash('Alex@12345', 12);

        // Insert or retrieve Raj.
        const rajResult = await client.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             ON CONFLICT (LOWER(email))
             DO UPDATE SET name = EXCLUDED.name
             RETURNING id`,
            ['Raj', 'raj@example.com', rajPassword]
        );

        // Insert or retrieve Alex.
        const alexResult = await client.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             ON CONFLICT (LOWER(email))
             DO UPDATE SET name = EXCLUDED.name
             RETURNING id`,
            ['Alex', 'alex@example.com', alexPassword]
        );

        const rajId = rajResult.rows[0].id;
        const alexId = alexResult.rows[0].id;

        // Insert sample expenses.
        await client.query(
            `INSERT INTO expenses
             (user_id, title, amount, category, idempotency_key)
             VALUES
             ($1, 'Groceries', 1200.00, 'Food', 'raj-seed-001'),
             ($1, 'Electricity Bill', 850.00, 'Utilities', 'raj-seed-002'),
             ($2, 'Movie Tickets', 600.00, 'Entertainment', 'alex-seed-001'),
             ($2, 'Restaurant', 1500.00, 'Food', 'alex-seed-002')
             ON CONFLICT (user_id, idempotency_key) DO NOTHING`,
            [rajId, alexId]
        );


        await client.query('COMMIT');

        console.log('Database seeded successfully!');
        console.log('Raj:', rajId, '| raj@example.com');
        console.log('Alex:', alexId, '| alex@example.com');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Database seeding failed:', error.message);
        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
};

seedDatabase();
