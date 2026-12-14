
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import authRoutes from './routes/authRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';

const app = express();

// Security middleware.
app.use(helmet());
app.use(cors());

// Parse incoming JSON requests.
app.use(express.json());

// Basic health-check endpoint.
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Expense API is running'
    });
});

// Authentication routes.
app.use('/api/auth', authRoutes);

// Protected expense routes.
app.use('/api/expenses', expenseRoutes);

// Handle unknown routes.
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Handle malformed JSON and other application errors.
app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON request body'
        });
    }

    console.error('Application error:', error.message);

    return res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
});

export default app;
