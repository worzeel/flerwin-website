const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Database path for production - use environment variable or default
const dbPath = process.env.DATABASE_PATH || '/var/lib/flerwin-website/database.db';

function initializeProductionDb() {
  console.log('🗄️  Initializing production database...');
  
  // Ensure the directory exists
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    console.log('Creating database directory:', dbDir);
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  const db = new Database(dbPath);
  
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TRIGGER IF NOT EXISTS update_pages_timestamp 
    AFTER UPDATE ON pages
    BEGIN
      UPDATE pages SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
  `);
  
  // Check if we have any pages
  const pageCount = db.prepare('SELECT COUNT(*) as count FROM pages').get();
  
  if (pageCount.count === 0) {
    console.log('📝 Creating sample pages...');
    
    // Insert sample home page
    db.prepare(`
      INSERT INTO pages (slug, title, content)
      VALUES (?, ?, ?)
    `).run('home', 'Welcome', `# Welcome to Flerwin Website

This is your new website! You can edit this content through the admin panel at /admin.

To get started:
1. Visit /admin to manage your pages
2. Create new pages or edit existing ones
3. All changes are saved automatically

Enjoy your new website!`);
    
    // Insert sample about page
    db.prepare(`
      INSERT INTO pages (slug, title, content)
      VALUES (?, ?, ?)
    `).run('about', 'About', `# About

This is the about page. You can customize this content through the admin panel.

Add information about:
- Who you are
- What you do  
- How to contact you
- Your background or story

Edit this page at /admin to make it your own!`);
    
    console.log('✅ Sample pages created');
  } else {
    console.log(`✅ Database already has ${pageCount.count} page(s)`);
  }
  
  db.close();
  console.log('✅ Production database initialized successfully');
}

// Allow running this script directly
if (require.main === module) {
  initializeProductionDb();
}

module.exports = { initializeProductionDb };