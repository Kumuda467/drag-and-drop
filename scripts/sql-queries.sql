-- FormCraft Pro Database Queries
-- Use these queries to directly view your database data

-- ==============================================
-- BASIC DATABASE INFORMATION
-- ==============================================

-- Show all tables in the database
SHOW TABLES;

-- Show table structures
DESCRIBE users;
DESCRIBE forms;
DESCRIBE form_submissions;
DESCRIBE user_sessions;

-- ==============================================
-- USER QUERIES
-- ==============================================

-- View all users
SELECT 
    id,
    name,
    email,
    avatar_url,
    is_active,
    last_login,
    created_at,
    updated_at
FROM users 
ORDER BY created_at DESC;

-- Count total users
SELECT COUNT(*) as total_users FROM users;

-- Count active users
SELECT COUNT(*) as active_users FROM users WHERE is_active = TRUE;

-- Count users created in last 7 days
SELECT COUNT(*) as new_users_last_week 
FROM users 
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY);

-- View users with their form count
SELECT 
    u.id,
    u.name,
    u.email,
    COUNT(f.id) as form_count,
    u.created_at
FROM users u
LEFT JOIN forms f ON u.id = f.user_id
GROUP BY u.id, u.name, u.email, u.created_at
ORDER BY form_count DESC;

-- ==============================================
-- FORM QUERIES
-- ==============================================

-- View all forms with owner information
SELECT 
    f.id,
    f.title,
    f.description,
    f.is_public,
    f.is_active,
    u.name as owner_name,
    u.email as owner_email,
    f.created_at,
    f.updated_at,
    (SELECT COUNT(*) FROM form_submissions WHERE form_id = f.id) as submission_count
FROM forms f
JOIN users u ON f.user_id = u.id
ORDER BY f.updated_at DESC;

-- Count total forms
SELECT COUNT(*) as total_forms FROM forms;

-- Count public forms
SELECT COUNT(*) as public_forms FROM forms WHERE is_public = TRUE;

-- Count active forms
SELECT COUNT(*) as active_forms FROM forms WHERE is_active = TRUE;

-- Forms with most submissions
SELECT 
    f.id,
    f.title,
    u.name as owner_name,
    COUNT(fs.id) as submission_count
FROM forms f
JOIN users u ON f.user_id = u.id
LEFT JOIN form_submissions fs ON f.id = fs.form_id
GROUP BY f.id, f.title, u.name
ORDER BY submission_count DESC
LIMIT 10;

-- View form data (JSON structure)
SELECT 
    f.id,
    f.title,
    f.form_data,
    JSON_LENGTH(f.form_data) as element_count
FROM forms f
ORDER BY f.updated_at DESC
LIMIT 5;

-- ==============================================
-- SUBMISSION QUERIES
-- ==============================================

-- View all submissions
SELECT 
    fs.id,
    fs.form_id,
    f.title as form_title,
    u.name as owner_name,
    fs.ip_address,
    fs.user_agent,
    JSON_LENGTH(fs.submission_data) as field_count,
    fs.submitted_at
FROM form_submissions fs
JOIN forms f ON fs.form_id = f.id
JOIN users u ON f.user_id = u.id
ORDER BY fs.submitted_at DESC;

-- Count total submissions
SELECT COUNT(*) as total_submissions FROM form_submissions;

-- Submissions in last 24 hours
SELECT COUNT(*) as submissions_last_24h 
FROM form_submissions 
WHERE submitted_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR);

-- Submissions by form
SELECT 
    f.id,
    f.title,
    u.name as owner_name,
    COUNT(fs.id) as submission_count
FROM forms f
JOIN users u ON f.user_id = u.id
LEFT JOIN form_submissions fs ON f.id = fs.form_id
GROUP BY f.id, f.title, u.name
ORDER BY submission_count DESC;

-- View submission data (JSON content)
SELECT 
    fs.id,
    f.title as form_title,
    fs.submission_data,
    fs.submitted_at
FROM form_submissions fs
JOIN forms f ON fs.form_id = f.id
ORDER BY fs.submitted_at DESC
LIMIT 5;

-- ==============================================
-- SESSION QUERIES
-- ==============================================

-- View all sessions
SELECT 
    us.id,
    us.user_id,
    u.name as user_name,
    u.email,
    us.expires_at,
    us.created_at,
    CASE 
        WHEN us.expires_at > NOW() THEN 'Active'
        ELSE 'Expired'
    END as status
FROM user_sessions us
JOIN users u ON us.user_id = u.id
ORDER BY us.created_at DESC;

-- Count total sessions
SELECT COUNT(*) as total_sessions FROM user_sessions;

-- Count active sessions
SELECT COUNT(*) as active_sessions 
FROM user_sessions 
WHERE expires_at > NOW();

-- Count expired sessions
SELECT COUNT(*) as expired_sessions 
FROM user_sessions 
WHERE expires_at <= NOW();

-- Sessions by user
SELECT 
    u.id,
    u.name,
    u.email,
    COUNT(us.id) as session_count,
    MAX(us.created_at) as last_session
FROM users u
LEFT JOIN user_sessions us ON u.id = us.user_id
GROUP BY u.id, u.name, u.email
ORDER BY session_count DESC;

-- ==============================================
-- ANALYTICS QUERIES
-- ==============================================

-- Overall statistics
SELECT 
    (SELECT COUNT(*) FROM users) as total_users,
    (SELECT COUNT(*) FROM forms) as total_forms,
    (SELECT COUNT(*) FROM form_submissions) as total_submissions,
    (SELECT COUNT(*) FROM user_sessions WHERE expires_at > NOW()) as active_sessions;

-- Daily statistics for last 7 days
SELECT 
    DATE(created_at) as date,
    COUNT(*) as new_users
FROM users 
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY DATE(created_at)
ORDER BY date;

-- Form creation statistics
SELECT 
    DATE(created_at) as date,
    COUNT(*) as new_forms
FROM forms 
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY DATE(created_at)
ORDER BY date;

-- Submission statistics
SELECT 
    DATE(submitted_at) as date,
    COUNT(*) as new_submissions
FROM form_submissions 
WHERE submitted_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY DATE(submitted_at)
ORDER BY date;

-- ==============================================
-- MAINTENANCE QUERIES
-- ==============================================

-- Clean expired sessions (run this to clean up)
-- DELETE FROM user_sessions WHERE expires_at < NOW();

-- Show database size
SELECT 
    table_name,
    ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Size (MB)'
FROM information_schema.tables 
WHERE table_schema = 'formcraft_pro'
ORDER BY (data_length + index_length) DESC;

-- Show table row counts
SELECT 
    'users' as table_name, COUNT(*) as row_count FROM users
UNION ALL
SELECT 
    'forms' as table_name, COUNT(*) as row_count FROM forms
UNION ALL
SELECT 
    'form_submissions' as table_name, COUNT(*) as row_count FROM form_submissions
UNION ALL
SELECT 
    'user_sessions' as table_name, COUNT(*) as row_count FROM user_sessions;

-- ==============================================
-- EXAMPLE QUERIES FOR SPECIFIC DATA
-- ==============================================

-- Find forms by a specific user
-- SELECT * FROM forms WHERE user_id = 1;

-- Find submissions for a specific form
-- SELECT * FROM form_submissions WHERE form_id = 1;

-- Find all sessions for a specific user
-- SELECT * FROM user_sessions WHERE user_id = 1;

-- Search forms by title
-- SELECT * FROM forms WHERE title LIKE '%contact%';

-- Find users who haven't logged in recently
-- SELECT * FROM users WHERE last_login < DATE_SUB(NOW(), INTERVAL 30 DAY);


