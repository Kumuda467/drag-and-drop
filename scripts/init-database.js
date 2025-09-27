const { testConnection, initializeDatabase } = require('../config/database');
require('dotenv').config();

const initDatabase = async () => {
    console.log('🚀 Initializing FormCraft Pro Database...');
    
    // Test connection
    const connected = await testConnection();
    if (!connected) {
        console.error('❌ Failed to connect to database. Please check your configuration.');
        process.exit(1);
    }
    
    // Initialize tables
    const initialized = await initializeDatabase();
    if (!initialized) {
        console.error('❌ Failed to initialize database tables.');
        process.exit(1);
    }
    
    console.log('✅ Database initialization completed successfully!');
    console.log('📊 You can now start using FormCraft Pro with database support.');
    process.exit(0);
};

initDatabase().catch(error => {
    console.error('❌ Database initialization error:', error);
    process.exit(1);
});

