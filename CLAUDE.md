# Flerwin Website - Claude Session Notes

## Project Overview
A Next.js TypeScript application with SQLite database for content management, designed for server deployment with Nginx proxy.

## Current Status ✅ DEPLOYED & RUNNING
- **Full Next.js Server Application**: Complete server-side rendering and API routes ✅ DEPLOYED
- **Admin Interface**: Create, edit, delete pages at `/admin` ✅ AVAILABLE ON SERVER
- **Dynamic Pages**: Pages accessible at `/{slug}` routes ✅ LIVE
- **Database**: SQLite with pages table only ✅ DEPLOYED
- **API Routes**: Full CRUD operations (no authentication needed) ✅ RUNNING
- **Server Deployment**: ✅ COMPLETED - Service active and running on port 3000

## Key Components Built

### Server Architecture
- No authentication system - admin interface publicly available (secure your server)
- **User separation security**: Frontend files owned by nginx user, backend service runs as separate user
- Clean database schema with just pages table
- Streamlined API routes without auth overhead
- Full Next.js server with SSR and API routes
- **Security isolation**: Backend service cannot modify frontend files

### Database & API
- SQLite database (`database.db`) with simplified pages table
- API routes at `/api/pages/` for CRUD operations (no authentication)
- Database utilities in `src/lib/db.ts`
- **Database location**: Defaults to `./database.db` in current directory
- **Production database**: Set custom location via `DATABASE_PATH` environment variable
- **Build-time compatibility**: Uses local database for static generation during build
- **Database preservation**: Deployment preserves existing production database to prevent data loss

### Frontend
- Admin interface at `/admin` for content management
- Dynamic page rendering with Markdown support
- Responsive design with Tailwind CSS and mobile-friendly navigation
- Mobile hamburger menu for navigation on small screens
- Server-side rendering with API fallbacks
- Consistent page styling across main and individual pages

### Deployment System
- `npm run deploy:server` - Full server deployment to VPS/Droplet with user separation
- `npm run deploy:server:dry-run` - Test deployment without uploading
- **Automated user creation**: Creates backend service user with restricted permissions
- **Nginx proxy configuration**: Auto-generated with security best practices
- **Systemd service management**: Secure service configuration with hardening
- **File permission separation**: Frontend (www-data) and backend (flerwin-website) users

## Development Commands

```bash
# Start development server
npm run dev

# Setup with sample data
npm run setup

# Build for production
npm run build

# Start production server locally
npm start
```

## Server Deployment Commands

```bash
# INITIAL SERVER SETUP (run once per server)
npm run server:setup              # Install Node.js, create users, directories
npm run server:setup:dry-run      # Preview initial setup actions

# APPLICATION DEPLOYMENT (run for each deployment)
npm run deploy                     # Deploy application to configured server
npm run deploy:dry-run            # Preview deployment actions
```

## Recent Updates
- **Git Security Setup (Latest - Aug 30, 2025)**: Secured codebase for git repository setup
  - Enhanced .gitignore to exclude all sensitive configuration files
  - Added protection for deploy-config.json (contains server credentials)
  - Added protection for generated nginx configs, SSH keys, logs, and temp files
  - Created deploy-config.example.json template for secure setup
  - Verified no hardcoded credentials or secrets in source code
  - Safe for public git repositories with proper .gitignore configuration
- **Database Preservation Fix (Aug 30, 2025)**: Fixed deployment script overwriting production database
  - Added production database detection to prevent data loss during deployment
  - Deployment now preserves existing production database with all user-created content
  - Only initializes new database if no production database exists (first deployment)
  - Fixed issue where admin-created content was being lost on redeployment
  - Updated in `scripts/deploy-server.js:327-353` with smart database handling logic
- **Mobile Navigation Fix (Aug 30, 2025)**: Fixed navigation links disappearing on mobile devices
  - Added responsive hamburger menu button that appears only on mobile screens
  - Implemented collapsible mobile menu with all page navigation links
  - Added active page highlighting in mobile menu to match desktop behavior
  - Menu automatically closes when a link is selected for better UX
  - Fixed both main page (`src/app/page.tsx`) and individual page (`src/app/[slug]/page.tsx`) navigation
  - Navigation now properly accessible on all screen sizes and mobile devices
- **Page Display Consistency (Aug 30, 2025)**: Updated individual page layout to match main page styling
  - Adjusted article container styling in `[slug]/page.tsx` to match main page content display
  - Ensures consistent visual presentation across all pages
- **Nginx Configuration Fix (Aug 29, 2025)**: Fixed 403 error for Next.js server deployment
  - Updated nginx config to proxy all requests to Next.js server instead of looking for static index.html
  - Removed problematic `try_files` directive that was causing 403 errors when no index.html exists
  - Fixed nginx config generation in both local file and deployment script
  - Next.js server handles all page routing, nginx only serves static assets from `/_next/static/`
- **Script Organization (Aug 29, 2025)**: Split deployment into initial setup and deployment scripts for better workflow
  - Created `scripts/initial-server-setup.js` for one-time server preparation (Node.js, users, directories)
  - Updated `scripts/deploy-server.js` to focus only on application deployment (faster subsequent deployments)  
  - Added `npm run server:setup` and `npm run server:setup:dry-run` commands
  - Added server setup verification to prevent deployment to unprepared servers
  - Deployment now skips system package installation for faster repeated deployments
- **Deployment Script Fixes (Aug 29, 2025)**: Fixed multiple deployment issues
  - Added direct npm/node detection bypass to avoid complex bash script when tools are already working - added fast path in `scripts/deploy-server.js:380-410`
  - Added npm/node version testing and direct deployment path when `/usr/bin/npm` and `/usr/bin/node` are functional
  - Fixed SSH commands running locally instead of on remote server - simplified command structure and fixed PATH escaping
  - Fixed shell command parsing issues that caused deployment commands to execute on local machine instead of remote server
  - Fixed "NPM_PATH is not defined" error source - was caused by missing `/tmp/node-path.txt` file when bash script failed silently
  - Added proper server environment checking with individual SSH commands for user, PATH, npm, and node detection
  - Added proper error handling for missing node path file with fallback detection in `scripts/deploy-server.js:571-589`
  - Added comprehensive bash script execution debugging for silent failures - enhanced error handling
  - Added script upload tracking, execution tracing with `bash -x`, and script content inspection on failure
  - Fixed JavaScript template literal syntax error causing deployment script crash - escaped bash `${NPM_PATH}` variables
  - Fixed "Private field '#NPM_PATH' must be declared in an enclosing class" syntax error
  - Added comprehensive bash script debugging for NPM_PATH undefined error - disabled `set -e` during detection phase
  - Added early debug output showing user, directory, PATH, and npm detection steps
  - Fixed bash script failing before error handling by using permissive mode during npm detection
  - Enhanced npm path detection with PATH refresh and detailed debugging output
  - Added PATH refresh to include newly installed system-wide npm after Node.js installation
  - Fixed Node.js accessibility for systemd service user - added system-wide Node.js installation in `scripts/deploy-server.js:203-211`
  - Added automatic Node.js v22.x installation via NodeSource repository for service user compatibility
  - Fixed systemd service user permission issues (service runs as `flerwin-website` user, needs access to Node.js)
  - Updated Node.js path detection to prefer system-wide installation over NVM paths
  - Fixed systemd service startup failure - added dynamic Node.js path detection
  - Fixed error code 203/EXEC by detecting correct Node.js path instead of hardcoded `/usr/bin/node`
  - Updated `createSystemdService` function to accept dynamic Node.js path parameter
  - Fixed missing build tools causing better-sqlite3 compilation failure - added system dependencies installation
  - Added `build-essential` and `python3` installation to support native Node.js modules compilation
  - Fixed "Error: not found: make" and node-gyp build failures for better-sqlite3
  - Fixed shell script quoting issues causing "unexpected EOF while looking for matching" and "syntax error: unexpected end of file" errors
  - Replaced complex inline shell script with separate bash script file approach in `scripts/deploy-server.js:339-454`
  - Fixed npm detection for NVM with symlinks and ownership issues - moved to dedicated script file with proper quoting
  - Added `npm --version` testing to verify npm actually works before using it
  - Added NVM environment sourcing as fallback (`source /root/.nvm/nvm.sh`) when direct path detection fails
  - Fixed npm symlink resolution issues (npm -> ../lib/node_modules/npm/bin/npm-cli.js)
  - Fixed ownership conflicts when NVM files owned by different user than deployment user
  - Added comprehensive npm path search including `/root/.nvm/versions/node/v*/bin/npm` and `$HOME/.nvm/versions/node/v*/bin/npm`
  - Added fallback to run npm as root when not accessible by service user (common with NVM in `/root/.nvm/`)
  - Fixed shell glob expansion issues in SSH context that prevented NVM npm detection
  - Added detailed error reporting and directory listing when npm not found
  - Removed deprecated `npx next export -o temp-static` command from `scripts/deploy-server.js:218`
  - Replaced with manual copying of static files from `.next/static` and `public` directories
  - Fixed "unknown option '-o'" error, "temp-static: No such file or directory" error, and "npm: command not found" error
  - Deployment now properly handles NVM installations with native module compilation requirements
- **Build System Fix (Aug 28, 2025)**: Fixed database initialization errors during `npm run build`
  - Simplified database path logic to use local `database.db` by default
  - Added directory creation with proper error handling in `src/lib/db.ts`
  - Improved `generateStaticParams` error handling for graceful build failures
  - Database now defaults to current directory during development and build
  - Production database path controlled via `DATABASE_PATH` environment variable only
- **Codebase Cleanup**: Removed all obsolete static export files and scripts, simplified package.json commands
- **Static File Removal**: Removed `out/` directory, `src/data/pages.json`, `/static` route, and related build scripts
- **Script Consolidation**: Simplified deployment commands to `npm run deploy` and `npm run deploy:dry-run`
- **Database-First Build**: Updated static generation to use live database instead of static JSON files
- **Security Hardening**: Added user separation with configurable frontend/backend users for enhanced security
- **Configurable Deployment**: All paths and users now configurable via `deploy-config.json`
- **Database Path Configuration**: Database location configurable via `DATABASE_PATH` environment variable
- **User Isolation**: Backend service cannot write to frontend files, improving security posture

## Recent Issues Fixed
- **Production Database Overwrite (Latest - Aug 30, 2025)**: Fixed deployment destroying user-created content
  - Issue: Deployment script always copied local database to production, overwriting admin-created pages
  - Root cause: Missing production database existence check in `scripts/deploy-server.js:330`
  - Solution: Added smart database detection that preserves existing production data
  - Result: Admin interface content now persists across deployments, no data loss
- **Mobile Navigation Missing (Aug 30, 2025)**: Fixed navigation links disappearing on mobile/small screens
  - Issue: Navigation links hidden on mobile due to `hidden md:flex` classes, no mobile menu implementation
  - Solution: Added hamburger menu button with collapsible dropdown menu for mobile navigation
  - Result: Navigation now fully accessible on all device sizes with responsive design
- **Deployment Script Failures (Aug 29, 2025)**: Fixed multiple deployment errors
  - Issue 1: Shell syntax error "syntax error near unexpected token '('" in echo statements during SSH execution
  - Solution 1: Removed parentheses from echo statements that were being interpreted as shell syntax
  - Issue 2: "npm: command not found" and "sudo: ci: command not found" during SSH execution due to NVM npm path issues  
  - Solution 2: Enhanced npm path detection for NVM installations in `/root/.nvm/` with fallback to run as root when service user can't access npm
  - Issue 3: "unknown option '-o'" error from deprecated `npx next export -o temp-static` command  
  - Solution 3: Replaced with manual copying of `.next/static` and `public` directories
  - Result: `npm run deploy` now works correctly with NVM installations and proper ownership handling
- **Build Database Errors (Aug 28, 2025)**: Fixed "permission denied" errors during `npm run build`
  - Database path no longer defaults to production `/var/lib/flerwin-website/` during build
  - Build process now uses local `database.db` in current directory
  - Added proper error handling for missing database directories
- **Static Export 404 Errors**: Converted to full server deployment, eliminating static export issues entirely
- **Data Loading Priority**: API calls now correctly prioritized for server environment
- **Admin Interface Access**: Admin panel now properly available on production server
- **Database Path**: Updated to use consistent production path `/opt/flerwin-app/database.db`
- **Deployment Complexity**: Simplified with single command `npm run deploy:server`

## Previous Issues Fixed
- **API Routes Missing**: Recreated all `/api/pages/` endpoints after build script moved them
- **Static Export Config**: Removed `output: export` from `next.config.js` for development mode
- **generateStaticParams Conflicts**: Removed problematic layout causing export errors

## Architecture Notes
- **Development**: Next.js with API routes and SQLite (`./database.db`)
- **Production**: Full Next.js server with Nginx proxy (configurable paths)
- **Security**: User separation - frontend files (www-data), backend service (flerwin-website)
- **Database**: SQLite in both environments, configurable location via `DATABASE_PATH`
- **Admin Interface**: Available in both development and production (secure your server!)
- **Important**: All API calls require trailing slashes due to `trailingSlash: true` config
- **Data Loading Priority**: API calls first (live database), static data fallback for resilience
- **Server Architecture**: Frontend files served by Nginx, API routes proxied to Next.js server

## Admin Usage
1. **Development Mode**: 
   - Start with `npm run dev`
   - Navigate to `http://localhost:3000/admin` to manage pages
   - No authentication required - secure your server in production

2. **Production Mode**:
   - Deploy with `npm run deploy:server`
   - Navigate to `https://your-domain.com/admin` to manage pages
   - Admin interface publicly accessible - secure your server properly
   - Consider adding authentication or IP restrictions via Nginx

3. **Content Management**:
   - Create, edit, and delete pages through admin interface
   - Special "home" page controls main page content
   - Regular pages appear in navigation menu
   - Changes saved immediately to database
   - All changes persist and are immediately live

4. **Home Page**:
   - Create/edit a page with slug "home" to customize the main page
   - Home page content appears prominently on the main page
   - Home page is filtered out of navigation (users click "Flerwin Website" to return home)

## Server Deployment

### **Full Next.js Server** - Current Architecture
- **Frontend**: Static assets served directly by Nginx (configurable path, default: `/var/www`)
- **Backend**: Next.js server (configurable path/port, default: `/opt/flerwin-app` on port 3000)
- **Database**: SQLite file at configurable location (default: `/var/lib/flerwin-website/database.db`)
- **Users**: Configurable frontend user (default: www-data) and backend user (default: flerwin-website)
- **Admin Interface**: Available at `/admin` endpoint
- **API Routes**: Available at `/api/*` endpoints  
- **Nginx Proxy**: Routes API calls and admin to Next.js server
- **Security**: Backend service isolated from frontend files
- **Updates**: Edit via admin interface or redeploy entire application

## Git Repository Security

This codebase is ready for git repository setup with proper security measures:

### Protected Files (via .gitignore)
- **`deploy-config.json`** - Contains server credentials and connection details
- **`database.db`** - Local development database with potentially sensitive content
- **`nginx-*.txt`** - Generated server configuration files
- **SSH keys** - Any accidentally placed private keys (*.pem, id_rsa*, etc.)
- **Environment files** - .env files that might contain secrets
- **Temporary files** - Build artifacts, logs, and deployment temp files

### Setup Instructions for New Developers
1. **Clone repository**: Standard git clone
2. **Copy configuration**: `cp deploy-config.example.json deploy-config.json`
3. **Edit configuration**: Update deploy-config.json with your server details
4. **Install dependencies**: `npm install`
5. **Setup database**: `npm run setup` (creates local database.db)
6. **Start development**: `npm run dev`

### Important Security Notes
- Never commit your `deploy-config.json` to git (contains server credentials)
- The example config template is safe to commit and helps other developers
- Database files are ignored to prevent accidental commit of user data
- All generated files (nginx configs, logs) are automatically ignored

## Next Steps for New Servers
- **Server Setup**: Create your droplet/VPS with SSH access
- **Configuration**: Run `npm run deploy:dry-run` to create `deploy-config.json`, then edit with:
  - Your server connection details (host, username, SSH key)
  - Custom user names (frontendUser, backendUser) if desired
  - Custom paths (frontendPath, backendPath, dbPath) if needed
  - Custom port and service name if required
- **Initial Server Setup**: Run `npm run server:setup` (one-time setup: Node.js, users, directories)
- **Deploy Application**: Run `npm run deploy` to deploy your application
- **Nginx Setup**: Follow the generated nginx configuration in `nginx-site-config.txt`
- **Content Management**: Access `/admin` on your server to create and manage pages
- **Future Updates**: 
  - Code changes: `npm run deploy` (fast, skips system setup)
  - Content changes: Use `/admin` interface (live updates)
- **Security**: `/admin` now protected with HTTP Basic Authentication (see Admin Security section below)

## Admin Security Setup

To secure the `/admin` interface with HTTP Basic Authentication:

### 1. Install htpasswd utility:
```bash
sudo apt-get install apache2-utils
```

### 2. Create admin user and password:
```bash
sudo htpasswd -c /etc/nginx/.htpasswd admin
```
This will prompt you to create a password for the "admin" user.

### 3. Update nginx configuration:
The generated `nginx-site-config.txt` now includes authentication for `/admin`:
```nginx
location /admin {
    auth_basic "Admin Area";
    auth_basic_user_file /etc/nginx/.htpasswd;
    # ... proxy settings
}
```

### 4. Reload nginx:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

### 5. Access admin:
Navigate to `https://your-domain.com/admin` - you'll be prompted for the username/password you created.

### Additional Security Options:
- **IP Restrictions**: Add `allow IP_ADDRESS; deny all;` to the `/admin` location block
- **Multiple Users**: Add more users with `sudo htpasswd /etc/nginx/.htpasswd username2`
- **SSL/HTTPS**: Set up SSL certificates to encrypt the authentication

## Key Files
- `scripts/initial-server-setup.js` - One-time server setup (Node.js, users, directories)
- `scripts/deploy-server.js` - Application deployment script (fast, repeatable)
- `scripts/dev-setup.js` - Development environment setup
- `scripts/init-production-db.js` - Database initialization (respects DATABASE_PATH)
- `NGINX_SETUP.md` - Complete nginx configuration guide  
- `deploy-config.json` - Server configuration with user separation settings
- `src/lib/db.ts` - Database utilities with configurable path support
- `src/lib/static-data.ts` - Minimal fallback system (now database-first)

## Deploy Configuration Options

The `deploy-config.json` file supports these security and deployment options:

```json
{
  "host": "your-server.com",           // Server hostname
  "username": "your-username",         // SSH username
  "privateKeyPath": "~/.ssh/id_rsa",   // SSH key path
  
  "frontendPath": "/var/www",          // Frontend files location (standard nginx path)
  "frontendUser": "www-data",          // Frontend file owner (nginx user)
  
  "backendPath": "/opt/flerwin-app",   // Backend app location  
  "backendUser": "flerwin-website",    // Backend service user
  
  "dbPath": "/var/lib/flerwin-website/database.db", // Database location
  "serverPort": 3000,                  // Next.js server port
  "serviceName": "flerwin-website"     // Systemd service name
}
```

---
*Last updated: 2025-08-30 - ✅ DATABASE PRESERVATION FIXED! Production content now preserved during deployments + mobile navigation fully responsive*