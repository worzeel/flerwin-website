# Nginx Setup Guide for Flerwin Website

This guide explains how to configure Nginx to work with your Next.js server deployment.

## Architecture Overview

- **Frontend Static Files**: `/var/www/site` (served directly by Nginx)
- **Backend Next.js Server**: `/opt/flerwin-app` (running on port 3000)
- **Database**: `/opt/flerwin-app/database.db` (SQLite)
- **Admin Panel**: Proxied to Next.js server

## Nginx Configuration

After deployment, you'll have a `nginx-site-config.txt` file. Here's how to use it:

### 1. Install Nginx (if not already installed)

```bash
sudo apt update
sudo apt install nginx
```

### 2. Create Site Configuration

```bash
# Copy the generated config to Nginx sites-available
sudo cp nginx-site-config.txt /etc/nginx/sites-available/flerwin-website

# Edit the configuration to update your domain
sudo nano /etc/nginx/sites-available/flerwin-website
# Change "your-domain.com" to your actual domain or IP address
```

### 3. Enable the Site

```bash
# Create symbolic link to enable the site
sudo ln -s /etc/nginx/sites-available/flerwin-website /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default
```

### 4. Test and Reload Nginx

```bash
# Test the configuration
sudo nginx -t

# If test passes, reload nginx
sudo systemctl reload nginx
```

## How the Routing Works

### Static Files (Direct Nginx)
- `/` → Index page from `/var/www/site/index.html`
- `/_next/static/` → Next.js assets served directly
- `/favicon.ico`, `/robots.txt` → Static files

### Dynamic Routes (Proxied to Next.js)
- `/api/*` → Proxied to `localhost:3000`
- `/admin` → Proxied to `localhost:3000`
- `/[slug]` → Proxied to `localhost:3000` (dynamic pages)

### Fallback
- Any unmatched route → Proxied to Next.js server

## SSL/HTTPS Setup (Recommended)

### Using Certbot (Let's Encrypt)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal is usually set up automatically
sudo systemctl status certbot.timer
```

### Manual SSL Certificate

If you have your own SSL certificates:

```nginx
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    # ... rest of your configuration
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

## Troubleshooting

### 502 Bad Gateway
- Check if Next.js server is running: `sudo systemctl status flerwin-app`
- Check server logs: `sudo journalctl -u flerwin-app -f`
- Verify port 3000 is listening: `sudo ss -tlnp | grep :3000`

### 404 Errors
- Check Nginx error logs: `sudo tail -f /var/log/nginx/error.log`
- Verify file permissions: `ls -la /var/www/site`
- Ensure www-data can read files: `sudo chown -R www-data:www-data /var/www/site`

### Admin Panel Not Loading
- Check if admin routes are being proxied correctly
- Verify Next.js server is responding: `curl http://localhost:3000/admin`
- Check firewall settings if running on different servers

### Database Issues
- Check database file permissions: `ls -la /opt/flerwin-app/database.db`
- Ensure www-data can write to database: `sudo chown www-data:www-data /opt/flerwin-app/database.db`
- Check database initialization: `sudo -u www-data node /opt/flerwin-app/scripts/init-production-db.js`

### Performance Optimization

Add these to your Nginx configuration for better performance:

```nginx
# Gzip compression
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

# Browser caching
location ~* \\.(css|js|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}

# Security headers
add_header X-Frame-Options DENY;
add_header X-Content-Type-Options nosniff;
add_header X-XSS-Protection "1; mode=block";
```

## Monitoring

### Check Service Status
```bash
# Next.js service status
sudo systemctl status flerwin-app

# Nginx status
sudo systemctl status nginx

# View logs
sudo journalctl -u flerwin-app -f
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Resource Usage
```bash
# Check disk usage
df -h
du -sh /opt/flerwin-app
du -sh /var/www/site

# Check memory/CPU
htop
```

## Updating Your Website

To update your website content or code:

1. Make changes locally
2. Run the deployment: `npm run deploy:server`
3. The service will automatically restart

The deployment script handles:
- Building the updated code
- Copying files to the server
- Restarting the Next.js service
- Preserving your database and configuration