
import jwt from 'jsonwebtoken';
import 'dotenv/config';

// Generate an access token for an authenticated user.
export const generateToken = (user) => {
    return jwt.sign(
        {
            userId: user.id,
            email: user.email
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '15m'
        }
    );
};

// Verify token signature and expiration.
export const verifyToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};
