
import express from 'express';

import authMiddleware from '../middleware/authMiddleware.js';

import {
    createExpense,
    getExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense
} from '../controllers/expenseController.js';

const router = express.Router();

// All expense endpoints require authentication.
router.use(authMiddleware);

// Create an expense.
router.post('/', createExpense);

// Get all expenses belonging to the logged-in user.
router.get('/', getExpenses);

// Get a specific expense.
router.get('/:id', getExpenseById);

// Update an expense.
router.put('/:id', updateExpense);

// Delete an expense.
router.delete('/:id', deleteExpense);

export default router;
