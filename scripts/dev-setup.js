const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function setupDevelopment() {
  console.log('Setting up development environment...');
  
  try {
    // Initialize database
    const dbPath = path.join(process.cwd(), 'database.db');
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
    
    // Check if we already have data
    const existingPages = db.prepare('SELECT COUNT(*) as count FROM pages').get();
    
    if (existingPages.count === 0) {
      console.log('Creating sample pages...');
      
      const samplePages = [
        {
          slug: 'home',
          title: 'Home Page',
          content: `# Welcome to Flerwin Website

Hello, my name is Antonio Broughton, and this is my main website.

It is a work in progress, and should have more stuff soon.

## About This Site

This website is built with Next.js and allows for easy content management through a local admin interface.

Feel free to explore the pages using the navigation above!`
        },
        {
          slug: 'about',
          title: 'About Us', 
          content: `# About Us

Welcome to our website! This is a simple content management system built with Next.js and SQLite.

## Features

- **Easy Content Management**: Add, edit, and delete pages through the admin interface
- **Modern Design**: Clean, responsive design built with Tailwind CSS
- **Static Export**: Deploy as static files to any web server
- **Markdown Support**: Write content in Markdown format

## How to Use

1. Visit the [Admin Panel](/admin) to manage your content
2. Create new pages or edit existing ones
3. Use the build script to generate static files for deployment

This system is perfect for small websites, documentation, or personal blogs.`
        },
        {
          slug: 'contact',
          title: 'Contact',
          content: `# Contact Us

Get in touch with us using the information below.

## Contact Information

**Email**: info@flerwin-website.com  
**Phone**: (555) 123-4567

## Office Hours

- **Monday - Friday**: 9:00 AM - 5:00 PM
- **Saturday**: 10:00 AM - 2:00 PM
- **Sunday**: Closed

## Address

123 Main Street  
Anytown, ST 12345  
United States

---

*We look forward to hearing from you!*`
        }
      ];
      
      const insertStatement = db.prepare('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)');
      
      for (const page of samplePages) {
        insertStatement.run(page.slug, page.title, page.content);
        console.log(`Created page: ${page.title}`);
      }
    } else {
      console.log(`Database already has ${existingPages.count} pages.`);
    }
    
    // Close database connection
    db.close();
    
    // Create data directory if it doesn't exist
    const dataDir = path.join(process.cwd(), 'src/data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    console.log('Development environment setup complete!');
    console.log('Run "npm run dev" to start the development server.');
    
  } catch (error) {
    console.error('Setup failed:', error.message);
    process.exit(1);
  }
}

setupDevelopment();