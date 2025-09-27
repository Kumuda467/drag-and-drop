const express = require('express');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Get user statistics
router.get('/stats', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Get form count
        const [formCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM forms WHERE user_id = ? AND is_active = TRUE',
            [userId]
        );

        // Get total submissions across all user forms
        const [submissionCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM form_submissions fs ' +
            'JOIN forms f ON fs.form_id = f.id ' +
            'WHERE f.user_id = ?',
            [userId]
        );

        // Get public forms count
        const [publicFormCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM forms WHERE user_id = ? AND is_public = TRUE AND is_active = TRUE',
            [userId]
        );

        // Get recent activity (last 30 days)
        const [recentActivity] = await pool.execute(
            'SELECT COUNT(*) as count FROM forms WHERE user_id = ? AND updated_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
            [userId]
        );

        res.json({
            success: true,
            data: {
                totalForms: formCount[0].count,
                totalSubmissions: submissionCount[0].count,
                publicForms: publicFormCount[0].count,
                recentActivity: recentActivity[0].count
            }
        });

    } catch (error) {
        console.error('Get user stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get user's recent forms
router.get('/recent-forms', verifyToken, async (req, res) => {
    try {
        const { limit = 5 } = req.query;

        const [forms] = await pool.execute(
            'SELECT id, title, description, is_public, updated_at, ' +
            '(SELECT COUNT(*) FROM form_submissions WHERE form_id = forms.id) as submission_count ' +
            'FROM forms WHERE user_id = ? AND is_active = TRUE ' +
            'ORDER BY updated_at DESC LIMIT ?',
            [req.user.id, parseInt(limit)]
        );

        res.json({
            success: true,
            data: { forms }
        });

    } catch (error) {
        console.error('Get recent forms error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Deactivate user account
router.delete('/account', verifyToken, async (req, res) => {
    try {
        // Deactivate user account
        await pool.execute(
            'UPDATE users SET is_active = FALSE WHERE id = ?',
            [req.user.id]
        );

        // Deactivate all user forms
        await pool.execute(
            'UPDATE forms SET is_active = FALSE WHERE user_id = ?',
            [req.user.id]
        );

        // Clean up user sessions
        await pool.execute(
            'DELETE FROM user_sessions WHERE user_id = ?',
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'Account deactivated successfully'
        });

    } catch (error) {
        console.error('Deactivate account error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;

