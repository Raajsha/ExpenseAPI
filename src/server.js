
import 'dotenv/config';

import app from './app.js';
import { connectDatabase, closeDatabase } from './config/db.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Connect to PostgreSQL before starting the server.
        await connectDatabase();

        const server = app.listen(PORT, () => {
            console.log(`Expense API running on port ${PORT}`);
            console.log(`Health check: http://localhost:${PORT}/api/health`);
        });

        // Gracefully shut down the application.
        const shutdown = async () => {
            console.log('\nShutting down server...');

            server.close(async () => {
                await closeDatabase();
                process.exit(0);
            });
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);

    } catch (error) {
        console.error('Failed to start server:', error.message);
        await closeDatabase();
        process.exit(1);
    }
};

startServer();
