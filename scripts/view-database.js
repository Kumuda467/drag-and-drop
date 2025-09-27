const { pool } = require('../config/database');
require('dotenv').config();

// Function to display all users
const viewUsers = async () => {
    try {
        console.log('\n👥 USERS TABLE:');
        console.log('=' * 50);
        
        const [users] = await pool.execute(`
            SELECT id, name, email, avatar_url, is_active, 
                   last_login, created_at, updated_at 
            FROM users 
            ORDER BY created_at DESC
        `);
        
        if (users.length === 0) {
            console.log('No users found in the database.');
            return;
        }
        
        users.forEach(user => {
            console.log(`\n📧 User ID: ${user.id}`);
            console.log(`   Name: ${user.name}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Avatar: ${user.avatar_url || 'Not set'}`);
            console.log(`   Active: ${user.is_active ? '✅ Yes' : '❌ No'}`);
            console.log(`   Last Login: ${user.last_login || 'Never'}`);
            console.log(`   Created: ${user.created_at}`);
            console.log(`   Updated: ${user.updated_at}`);
            console.log('-'.repeat(40));
        });
        
        console.log(`\n📊 Total Users: ${users.length}`);
    } catch (error) {
        console.error('Error viewing users:', error.message);
    }
};

// Function to display all forms
const viewForms = async () => {
    try {
        console.log('\n📝 FORMS TABLE:');
        console.log('=' * 50);
        
        const [forms] = await pool.execute(`
            SELECT f.id, f.title, f.description, f.is_public, f.is_active,
                   f.created_at, f.updated_at, u.name as owner_name,
                   (SELECT COUNT(*) FROM form_submissions WHERE form_id = f.id) as submission_count
            FROM forms f
            JOIN users u ON f.user_id = u.id
            ORDER BY f.updated_at DESC
        `);
        
        if (forms.length === 0) {
            console.log('No forms found in the database.');
            return;
        }
        
        forms.forEach(form => {
            console.log(`\n📋 Form ID: ${form.id}`);
            console.log(`   Title: ${form.title}`);
            console.log(`   Description: ${form.description || 'No description'}`);
            console.log(`   Owner: ${form.owner_name}`);
            console.log(`   Public: ${form.is_public ? '🌐 Yes' : '🔒 No'}`);
            console.log(`   Active: ${form.is_active ? '✅ Yes' : '❌ No'}`);
            console.log(`   Submissions: ${form.submission_count}`);
            console.log(`   Created: ${form.created_at}`);
            console.log(`   Updated: ${form.updated_at}`);
            console.log('-'.repeat(40));
        });
        
        console.log(`\n📊 Total Forms: ${forms.length}`);
    } catch (error) {
        console.error('Error viewing forms:', error.message);
    }
};

// Function to display form submissions
const viewSubmissions = async () => {
    try {
        console.log('\n📨 FORM SUBMISSIONS TABLE:');
        console.log('=' * 50);
        
        const [submissions] = await pool.execute(`
            SELECT fs.id, fs.form_id, f.title as form_title, u.name as owner_name,
                   fs.ip_address, fs.user_agent, fs.submitted_at,
                   JSON_LENGTH(fs.submission_data) as field_count
            FROM form_submissions fs
            JOIN forms f ON fs.form_id = f.id
            JOIN users u ON f.user_id = u.id
            ORDER BY fs.submitted_at DESC
            LIMIT 10
        `);
        
        if (submissions.length === 0) {
            console.log('No form submissions found in the database.');
            return;
        }
        
        submissions.forEach(submission => {
            console.log(`\n📬 Submission ID: ${submission.id}`);
            console.log(`   Form: ${submission.form_title} (ID: ${submission.form_id})`);
            console.log(`   Owner: ${submission.owner_name}`);
            console.log(`   Fields Submitted: ${submission.field_count}`);
            console.log(`   IP Address: ${submission.ip_address}`);
            console.log(`   User Agent: ${submission.user_agent ? submission.user_agent.substring(0, 50) + '...' : 'Unknown'}`);
            console.log(`   Submitted: ${submission.submitted_at}`);
            console.log('-'.repeat(40));
        });
        
        console.log(`\n📊 Total Submissions: ${submissions.length}`);
    } catch (error) {
        console.error('Error viewing submissions:', error.message);
    }
};

// Function to display user sessions
const viewSessions = async () => {
    try {
        console.log('\n🔐 USER SESSIONS TABLE:');
        console.log('=' * 50);
        
        const [sessions] = await pool.execute(`
            SELECT us.id, us.user_id, u.name as user_name, u.email,
                   us.expires_at, us.created_at,
                   CASE 
                       WHEN us.expires_at > NOW() THEN '🟢 Active'
                       ELSE '🔴 Expired'
                   END as status
            FROM user_sessions us
            JOIN users u ON us.user_id = u.id
            ORDER BY us.created_at DESC
            LIMIT 10
        `);
        
        if (sessions.length === 0) {
            console.log('No user sessions found in the database.');
            return;
        }
        
        sessions.forEach(session => {
            console.log(`\n🔑 Session ID: ${session.id}`);
            console.log(`   User: ${session.user_name} (${session.email})`);
            console.log(`   Status: ${session.status}`);
            console.log(`   Expires: ${session.expires_at}`);
            console.log(`   Created: ${session.created_at}`);
            console.log('-'.repeat(40));
        });
        
        console.log(`\n📊 Total Sessions: ${sessions.length}`);
    } catch (error) {
        console.error('Error viewing sessions:', error.message);
    }
};

// Function to show database statistics
const showDatabaseStats = async () => {
    try {
        console.log('\n📊 DATABASE STATISTICS:');
        console.log('=' * 50);
        
        // Get counts
        const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
        const [formCount] = await pool.execute('SELECT COUNT(*) as count FROM forms');
        const [submissionCount] = await pool.execute('SELECT COUNT(*) as count FROM form_submissions');
        const [sessionCount] = await pool.execute('SELECT COUNT(*) as count FROM user_sessions');
        const [activeSessionCount] = await pool.execute('SELECT COUNT(*) as count FROM user_sessions WHERE expires_at > NOW()');
        
        console.log(`👥 Total Users: ${userCount[0].count}`);
        console.log(`📝 Total Forms: ${formCount[0].count}`);
        console.log(`📨 Total Submissions: ${submissionCount[0].count}`);
        console.log(`🔐 Total Sessions: ${sessionCount[0].count}`);
        console.log(`🟢 Active Sessions: ${activeSessionCount[0].count}`);
        
        // Get recent activity
        const [recentUsers] = await pool.execute('SELECT COUNT(*) as count FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)');
        const [recentForms] = await pool.execute('SELECT COUNT(*) as count FROM forms WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)');
        
        console.log(`\n📅 RECENT ACTIVITY (Last 7 days):`);
        console.log(`   New Users: ${recentUsers[0].count}`);
        console.log(`   New Forms: ${recentForms[0].count}`);
        
    } catch (error) {
        console.error('Error getting database stats:', error.message);
    }
};

// Main function to run all views
const viewDatabase = async () => {
    console.log('🔍 FormCraft Pro Database Viewer');
    console.log('=' * 50);
    
    try {
        // Test connection
        await pool.getConnection();
        console.log('✅ Database connection successful\n');
        
        // Show all data
        await viewUsers();
        await viewForms();
        await viewSubmissions();
        await viewSessions();
        await showDatabaseStats();
        
        console.log('\n🎉 Database view completed!');
        
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.log('\n💡 Make sure:');
        console.log('   1. MySQL server is running');
        console.log('   2. Database credentials are correct in .env file');
        console.log('   3. Database "formcraft_pro" exists');
    } finally {
        process.exit(0);
    }
};

// Run the database viewer
viewDatabase();


