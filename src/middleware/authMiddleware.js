
import { verifyToken } from '../utils/token.js';

const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Check whether the Authorization header exists.
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authentication token is required'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Invalid authorization format'
            });
        }

        // Verify token signature and expiration.
        const decoded = verifyToken(token);

        // Attach authenticated user information to request.
        req.user = {
            id: decoded.userId,
            email: decoded.email
        };

        next();

    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Authentication token has expired'
            });
        }

        return res.status(401).json({
            success: false,
            message: 'Invalid authentication token'
        });
    }
};

export default authMiddleware;
