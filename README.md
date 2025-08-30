# Flerwin Website

A simple, modern content management system built with Next.js, TypeScript, and SQLite. Perfect for small websites that need easy content management with the ability to deploy as static files.

## Features

- 🚀 **Modern Stack**: Next.js 14 + TypeScript + Tailwind CSS
- 📝 **Easy Content Management**: Admin interface for creating and editing pages
- 🗄️ **SQLite Database**: Lightweight, file-based database
- 📱 **Responsive Design**: Mobile-friendly interface
- 🎨 **Markdown Support**: Write content in Markdown format
- 📦 **Static Export**: Deploy as static files to any web server
- 🚀 **Easy Deployment**: SSH/SCP deployment scripts included

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up the development environment**:
   ```bash
   npm run setup
   ```

3. **Start development server**:
   ```bash
   npm run dev
   ```

4. **Visit the site**:
   - Main site: http://localhost:3000
   - Admin panel: http://localhost:3000/admin

## Project Structure

```
├── src/
│   ├── app/                 # Next.js app directory
│   │   ├── admin/          # Admin interface
│   │   ├── api/            # API routes
│   │   └── [slug]/         # Dynamic page routes
│   ├── components/         # React components
│   ├── lib/               # Database and utilities
│   └── types/             # TypeScript types
├── scripts/               # Build and deployment scripts
└── out/                   # Static build output (generated)
```

## Development

### Managing Content

1. Navigate to `/admin` to access the admin panel
2. Create, edit, or delete pages
3. Pages are stored in a local SQLite database (`database.db`)

### Database Location

- **Development**: `./database.db` (in project root)
- **Production**: `/var/lib/flerwin-website/database.db`

## Deployment

### Static Deployment (Recommended for Nginx)

1. **Build static files**:
   ```bash
   npm run build:static
   ```

2. **Configure deployment** (first time only):
   ```bash
   npm run deploy
   ```
   This creates `deploy-config.json` - edit it with your server details:
   ```json
   {
     "host": "your-server.com",
     "username": "your-username", 
     "remotePath": "/var/www/html",
     "privateKeyPath": "~/.ssh/id_rsa"
   }
   ```

3. **Deploy to server**:
   ```bash
   npm run deploy
   ```

### Server Setup (Nginx)

1. **Create database directory**:
   ```bash
   sudo mkdir -p /var/lib/flerwin-website
   sudo chown www-data:www-data /var/lib/flerwin-website
   ```

2. **Copy your database** (if you have existing content):
   ```bash
   scp database.db user@server:/var/lib/flerwin-website/database.db
   ```

3. **Nginx configuration**:
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       root /var/www/html;
       index index.html;
       
       location / {
           try_files $uri $uri/ $uri.html =404;
       }
   }
   ```

### Dynamic Deployment (Node.js Server)

If you need the admin interface on the server:

1. **Build the project**:
   ```bash
   npm run build
   ```

2. **Copy files to server** including:
   - All project files
   - `node_modules/` or run `npm install` on server
   - Database file (if existing)

3. **Start the server**:
   ```bash
   npm start
   ```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production (dynamic)
- `npm run build:static` - Build static files for deployment
- `npm run start` - Start production server (dynamic)
- `npm run deploy` - Deploy static files to server
- `npm run setup` - Initialize development environment
- `npm run lint` - Run ESLint

## Configuration

### Environment Variables

- `NODE_ENV` - Set to "production" for production builds

### Database Configuration

The database path is automatically determined:
- Development: `./database.db`
- Production: `/var/lib/flerwin-website/database.db`

## Content Management

### Creating Pages

1. Go to `/admin`
2. Click "New Page"
3. Fill in:
   - **Slug**: URL path (e.g., "about" → `/about`)
   - **Title**: Page title
   - **Content**: Markdown content

### Markdown Support

The editor supports basic Markdown:
- Headers: `# ## ###`
- Bold: `**bold**`
- Italic: `*italic*`
- Code: `` `code` ``
- Paragraphs and line breaks

## Troubleshooting

### Database Issues

If you get database errors:
1. Check file permissions
2. Ensure directory exists
3. For production, verify `/var/lib/flerwin-website/` exists and is writable

### Deployment Issues

1. **SSH Connection**: Verify SSH key and server access
2. **Permissions**: Ensure web directory is writable
3. **Build Errors**: Check that `npm run build:static` works locally

### Static Export Issues

If pages don't load after deployment:
1. Check Nginx configuration
2. Verify file permissions
3. Check browser console for errors

## License

MIT License - feel free to use this project for any purpose.