const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// Verify JWT token
const verifyToken = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Check if token exists in database and is not expired
        const [sessions] = await pool.execute(
            'SELECT * FROM user_sessions WHERE token = ? AND expires_at > NOW()',
            [token]
        );

        if (sessions.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired token.'
            });
        }

        // Get user information
        const [users] = await pool.execute(
            'SELECT id, name, email, avatar_url, is_active FROM users WHERE id = ?',
            [decoded.userId]
        );

        if (users.length === 0 || !users[0].is_active) {
            return res.status(401).json({
                success: false,
                message: 'User not found or inactive.'
            });
        }

        req.user = users[0];
        req.token = token;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token.'
            });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired.'
            });
        }
        
        console.error('Auth middleware error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error.'
        });
    }
};

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
};

// Store session in database
const storeSession = async (userId, token) => {
    try {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours from now
        
        await pool.execute(
            'INSERT INTO user_sessions (user_id, token, expires_at) VALUES (?, ?, ?)',
            [userId, token, expiresAt]
        );
        
        return true;
    } catch (error) {
        console.error('Error storing session:', error);
        return false;
    }
};

// Remove session from database
const removeSession = async (token) => {
    try {
        await pool.execute(
            'DELETE FROM user_sessions WHERE token = ?',
            [token]
        );
        return true;
    } catch (error) {
        console.error('Error removing session:', error);
        return false;
    }
};

// Clean expired sessions
const cleanExpiredSessions = async () => {
    try {
        const result = await pool.execute(
            'DELETE FROM user_sessions WHERE expires_at < NOW()'
        );
        console.log(`🧹 Cleaned ${result[0].affectedRows} expired sessions`);
        return true;
    } catch (error) {
        console.error('Error cleaning expired sessions:', error);
        return false;
    }
};

// Run session cleanup every hour
setInterval(cleanExpiredSessions, 60 * 60 * 1000);

module.exports = {
    verifyToken,
    generateToken,
    storeSession,
    removeSession,
    cleanExpiredSessions
};

