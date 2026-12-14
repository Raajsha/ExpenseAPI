
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

import app from '../src/app.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

let raj;
let alex;
let rajToken;
let alexToken;

const createExpense = async (token, key, data = {}) => {
    return request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', key)
        .send({
            title: 'Test Expense',
            amount: 500,
            category: 'Testing',
            ...data
        });
};

beforeAll(async () => {
    const uniqueId = randomUUID();

    // Create temporary test accounts.
    const rajResult = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        ['Test Raj', `test-raj-${uniqueId}@example.com`, 'test-hash']
    );

    const alexResult = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        ['Test Alex', `test-alex-${uniqueId}@example.com`, 'test-hash']
    );

    raj = rajResult.rows[0];
    alex = alexResult.rows[0];

    rajToken = generateToken(raj);
    alexToken = generateToken(alex);
});

afterAll(async () => {
    // Delete temporary users and their expenses.
    if (raj && alex) {
        await pool.query(
            'DELETE FROM users WHERE id = ANY($1)',
            [[raj.id, alex.id]]
        );
    }

    await pool.end();
});

describe('Expense API security tests', () => {

    test('Raj cannot read Alex expenses', async () => {
        const created = await createExpense(
            alexToken,
            randomUUID()
        );

        const expenseId = created.body.expense.id;

        const response = await request(app)
            .get(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${rajToken}`);

        expect(response.status).toBe(404);
    });

    test('Raj cannot update Alex expenses', async () => {
        const created = await createExpense(
            alexToken,
            randomUUID()
        );

        const expenseId = created.body.expense.id;

        const response = await request(app)
            .put(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${rajToken}`)
            .send({
                title: 'Unauthorized Update',
                amount: 1000,
                category: 'Testing'
            });

        expect(response.status).toBe(404);
    });

    test('Raj cannot delete Alex expenses', async () => {
        const created = await createExpense(
            alexToken,
            randomUUID()
        );

        const expenseId = created.body.expense.id;

        const response = await request(app)
            .delete(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${rajToken}`);

        expect(response.status).toBe(404);
    });

    test('Invalid JWT tokens are rejected', async () => {
        const response = await request(app)
            .get('/api/expenses')
            .set('Authorization', 'Bearer invalid.token.value');

        expect(response.status).toBe(401);
    });

    test('Expired JWT tokens are rejected', async () => {
        const expiredToken = jwt.sign(
            {
                userId: raj.id,
                email: raj.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '-1s'
            }
        );

        const response = await request(app)
            .get('/api/expenses')
            .set('Authorization', `Bearer ${expiredToken}`);

        expect(response.status).toBe(401);
    });

});

describe('Expense idempotency tests', () => {

    test('Repeated requests with the same key do not create duplicates', async () => {
        const key = randomUUID();

        const firstResponse = await createExpense(rajToken, key);

        const secondResponse = await createExpense(rajToken, key);

        expect(firstResponse.status).toBe(201);
        expect(secondResponse.status).toBe(200);

        expect(secondResponse.body.expense.id)
            .toBe(firstResponse.body.expense.id);

        const result = await pool.query(
            `SELECT COUNT(*) 
             FROM expenses
             WHERE user_id = $1 AND idempotency_key = $2`,
            [raj.id, key]
        );

        expect(Number(result.rows[0].count)).toBe(1);
    });

    test('Same key with different data returns 409 Conflict', async () => {
        const key = randomUUID();

        await createExpense(rajToken, key);

        const response = await createExpense(
            rajToken,
            key,
            {
                title: 'Different Expense',
                amount: 1000,
                category: 'Shopping'
            }
        );

        expect(response.status).toBe(409);
    });

    test('Concurrent duplicate requests create only one expense', async () => {
        const key = randomUUID();

        const requests = Array.from(
            { length: 10 },
            () => createExpense(rajToken, key)
        );

        const responses = await Promise.all(requests);

        // Exactly one request should create the expense.
        expect(
            responses.filter(response => response.status === 201)
        ).toHaveLength(1);

        // The other nine requests should return the existing expense.
        expect(
            responses.filter(response => response.status === 200)
        ).toHaveLength(9);

        const result = await pool.query(
            `SELECT COUNT(*)
             FROM expenses
             WHERE user_id = $1 AND idempotency_key = $2`,
            [raj.id, key]
        );

        expect(Number(result.rows[0].count)).toBe(1);
    });

});
