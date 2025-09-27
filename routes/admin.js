const express = require('express');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Admin dashboard - view all database data
router.get('/dashboard', verifyToken, async (req, res) => {
    try {
        // Get database statistics
        const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
        const [formCount] = await pool.execute('SELECT COUNT(*) as count FROM forms');
        const [submissionCount] = await pool.execute('SELECT COUNT(*) as count FROM form_submissions');
        const [sessionCount] = await pool.execute('SELECT COUNT(*) as count FROM user_sessions');
        const [activeSessionCount] = await pool.execute('SELECT COUNT(*) as count FROM user_sessions WHERE expires_at > NOW()');

        // Get recent users
        const [recentUsers] = await pool.execute(`
            SELECT id, name, email, created_at, last_login 
            FROM users 
            ORDER BY created_at DESC 
            LIMIT 10
        `);

        // Get recent forms
        const [recentForms] = await pool.execute(`
            SELECT f.id, f.title, f.description, f.created_at, u.name as owner_name
            FROM forms f
            JOIN users u ON f.user_id = u.id
            ORDER BY f.created_at DESC 
            LIMIT 10
        `);

        // Get recent submissions
        const [recentSubmissions] = await pool.execute(`
            SELECT fs.id, fs.form_id, f.title as form_title, fs.submitted_at, 
                   JSON_LENGTH(fs.submission_data) as field_count
            FROM form_submissions fs
            JOIN forms f ON fs.form_id = f.id
            ORDER BY fs.submitted_at DESC 
            LIMIT 10
        `);

        res.json({
            success: true,
            data: {
                stats: {
                    totalUsers: userCount[0].count,
                    totalForms: formCount[0].count,
                    totalSubmissions: submissionCount[0].count,
                    totalSessions: sessionCount[0].count,
                    activeSessions: activeSessionCount[0].count
                },
                recentUsers,
                recentForms,
                recentSubmissions
            }
        });

    } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all users
router.get('/users', verifyToken, async (req, res) => {
    try {
        const [users] = await pool.execute(`
            SELECT id, name, email, avatar_url, is_active, 
                   last_login, created_at, updated_at
            FROM users 
            ORDER BY created_at DESC
        `);

        res.json({
            success: true,
            data: { users }
        });

    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all forms
router.get('/forms', verifyToken, async (req, res) => {
    try {
        const [forms] = await pool.execute(`
            SELECT f.id, f.title, f.description, f.is_public, f.is_active,
                   f.created_at, f.updated_at, u.name as owner_name, u.email as owner_email,
                   (SELECT COUNT(*) FROM form_submissions WHERE form_id = f.id) as submission_count
            FROM forms f
            JOIN users u ON f.user_id = u.id
            ORDER BY f.updated_at DESC
        `);

        res.json({
            success: true,
            data: { forms }
        });

    } catch (error) {
        console.error('Get forms error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get form details with elements
router.get('/forms/:id/details', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [forms] = await pool.execute(`
            SELECT f.*, u.name as owner_name, u.email as owner_email
            FROM forms f
            JOIN users u ON f.user_id = u.id
            WHERE f.id = ?
        `, [id]);

        if (forms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        const form = forms[0];
        form.form_data = JSON.parse(form.form_data);

        res.json({
            success: true,
            data: { form }
        });

    } catch (error) {
        console.error('Get form details error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all submissions
router.get('/submissions', verifyToken, async (req, res) => {
    try {
        const [submissions] = await pool.execute(`
            SELECT fs.id, fs.form_id, f.title as form_title, 
                   u.name as owner_name, fs.ip_address, fs.user_agent,
                   fs.submitted_at, JSON_LENGTH(fs.submission_data) as field_count
            FROM form_submissions fs
            JOIN forms f ON fs.form_id = f.id
            JOIN users u ON f.user_id = u.id
            ORDER BY fs.submitted_at DESC
        `);

        res.json({
            success: true,
            data: { submissions }
        });

    } catch (error) {
        console.error('Get submissions error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get submission details
router.get('/submissions/:id/details', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [submissions] = await pool.execute(`
            SELECT fs.*, f.title as form_title, u.name as owner_name
            FROM form_submissions fs
            JOIN forms f ON fs.form_id = f.id
            JOIN users u ON f.user_id = u.id
            WHERE fs.id = ?
        `, [id]);

        if (submissions.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Submission not found'
            });
        }

        const submission = submissions[0];
        submission.submission_data = JSON.parse(submission.submission_data);

        res.json({
            success: true,
            data: { submission }
        });

    } catch (error) {
        console.error('Get submission details error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all sessions
router.get('/sessions', verifyToken, async (req, res) => {
    try {
        const [sessions] = await pool.execute(`
            SELECT us.id, us.user_id, u.name as user_name, u.email,
                   us.expires_at, us.created_at,
                   CASE 
                       WHEN us.expires_at > NOW() THEN 'active'
                       ELSE 'expired'
                   END as status
            FROM user_sessions us
            JOIN users u ON us.user_id = u.id
            ORDER BY us.created_at DESC
        `);

        res.json({
            success: true,
            data: { sessions }
        });

    } catch (error) {
        console.error('Get sessions error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;


