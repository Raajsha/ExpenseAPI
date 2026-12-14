
import pool from '../config/db.js';

// Create an expense.
export const createExpense = async (req, res) => {
    try {
        const { title, amount, category } = req.body;
        const userId = req.user.id;
        const idempotencyKey = req.headers['idempotency-key'];

        if (!idempotencyKey || !idempotencyKey.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Idempotency-Key header is required'
            });
        }

        if (
            typeof title !== 'string' ||
            typeof category !== 'string' ||
            !title.trim() ||
            !category.trim() ||
            amount === undefined ||
            amount === null ||
            amount === ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'Title, amount and category are required'
            });
        }

        const parsedAmount = Number(amount);

        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be a positive number'
            });
        }

        if (
            !/^\d+(\.\d{1,2})?$/.test(String(amount).trim()) ||
            parsedAmount > 99999999.99
        ) {
            return res.status(400).json({
                success: false,
                message: 'Amount must have at most two decimal places and fit within the supported range'
            });
        }

        const result = await pool.query(
            `INSERT INTO expenses
                (user_id, title, amount, category, idempotency_key)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, idempotency_key) DO NOTHING
             RETURNING *`,
            [
                userId,
                title.trim(),
                parsedAmount,
                category.trim(),
                idempotencyKey.trim()
            ]
        );

        // A new expense was successfully created.
        if (result.rows.length > 0) {
            return res.status(201).json({
                success: true,
                message: 'Expense created successfully',
                expense: result.rows[0]
            });
        }

        // The key already exists for this user.
        const existingResult = await pool.query(
            `SELECT * FROM expenses
             WHERE user_id = $1 AND idempotency_key = $2`,
            [userId, idempotencyKey.trim()]
        );

        const existingExpense = existingResult.rows[0];

        // Same key with different data is not allowed.
        if (
            existingExpense.title !== title.trim() ||
            Number(existingExpense.amount) !== parsedAmount ||
            existingExpense.category !== category.trim()
        ) {
            return res.status(409).json({
                success: false,
                message: 'Idempotency key has already been used with different expense data'
            });
        }

        // Same key and same data: return the existing expense.
        return res.status(200).json({
            success: true,
            message: 'Expense already exists',
            expense: existingExpense
        });

    } catch (error) {
        console.error('Create expense error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get all expenses belonging to the logged-in user.
export const getExpenses = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, title, amount, category, created_at, updated_at
             FROM expenses
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            expenses: result.rows
        });

    } catch (error) {
        console.error('Get expenses error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get one expense by ID.
export const getExpenseById = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, title, amount, category, created_at, updated_at
             FROM expenses
             WHERE id = $1 AND user_id = $2`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        return res.status(200).json({
            success: true,
            expense: result.rows[0]
        });

    } catch (error) {
        console.error('Get expense error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update an expense.
export const updateExpense = async (req, res) => {
    try {
        const { title, amount, category } = req.body;

        if (
            typeof title !== 'string' ||
            typeof category !== 'string' ||
            !title.trim() ||
            !category.trim() ||
            amount === undefined ||
            amount === null ||
            amount === ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'Title, amount and category are required'
            });
        }

        const parsedAmount = Number(amount);

        if (
            !Number.isFinite(parsedAmount) ||
            parsedAmount <= 0 ||
            !/^\d+(\.\d{1,2})?$/.test(String(amount).trim()) ||
            parsedAmount > 99999999.99
        ) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be positive and have at most two decimal places'
            });
        }

        const result = await pool.query(
            `UPDATE expenses
             SET title = $1,
                 amount = $2,
                 category = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5
             RETURNING id, title, amount, category, created_at, updated_at`,
            [
                title.trim(),
                parsedAmount,
                category.trim(),
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Expense updated successfully',
            expense: result.rows[0]
        });

    } catch (error) {
        console.error('Update expense error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Delete an expense.
export const deleteExpense = async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM expenses
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Expense deleted successfully'
        });

    } catch (error) {
        console.error('Delete expense error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
