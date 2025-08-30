const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration - update these values in deploy-config.json
const defaultConfig = {
  host: 'your-server.com',
  username: 'your-username',
  privateKeyPath: '~/.ssh/id_rsa',
  
  // Frontend static files location (served by nginx)
  frontendPath: '/var/www/site',
  frontendUser: 'www-data',  // User that owns frontend files (nginx user)
  
  // Backend Next.js app location
  backendPath: '/opt/flerwin-app',
  backendUser: 'flerwin-website',  // User that runs the Next.js server
  
  // Database location (should be writable by backendUser)
  dbPath: '/var/lib/flerwin-website/database.db',
  
  // Port for Next.js server
  serverPort: 3000,
  
  // Service name for systemd
  serviceName: 'flerwin-website',
  
  // Optional: separate group for shared access (if needed)
  sharedGroup: 'flerwin-group'
};

const configPath = path.join(process.cwd(), 'deploy-config.json');

function loadConfig() {
  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      return { ...defaultConfig, ...config };
    } catch (error) {
      console.error('Error reading deploy-config.json:', error.message);
      process.exit(1);
    }
  } else {
    console.log('Creating default deploy-config.json for server deployment...');
    fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
    console.log('Please edit deploy-config.json with your server details and run again.');
    console.log('\\nNew configuration options:');
    console.log('- frontendUser: User that owns frontend files (nginx user)');  
    console.log('- backendUser: User that runs the Next.js server');
    console.log('- dbPath: Location of the SQLite database');
    console.log('- serviceName: Name of the systemd service');
    process.exit(0);
  }
}

function createSystemdService(config, nodePath = '/usr/bin/node') {
  return `[Unit]
Description=Flerwin Website Next.js Server
After=network.target

[Service]
Type=simple
User=${config.backendUser}
Group=${config.backendUser}
WorkingDirectory=${config.backendPath}
Environment=NODE_ENV=production
Environment=PORT=${config.serverPort}
Environment=DATABASE_PATH=${config.dbPath}
ExecStart=${nodePath} server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

# Security settings
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=${path.dirname(config.dbPath)}
ReadOnlyPaths=${config.backendPath}

[Install]
WantedBy=multi-user.target
`;
}

function createNginxConfig(config) {
  return `server {
    listen 80;
    server_name your-domain.com;  # Replace with your domain
    
    # Serve static Next.js assets directly (these exist in ${config.frontendPath})
    location /_next/static/ {
        root ${config.frontendPath};
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }
    
    # Serve other static assets if they exist
    location /static/ {
        root ${config.frontendPath};
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }
    
    # Proxy API requests to Next.js server
    location /api/ {
        proxy_pass http://localhost:${config.serverPort};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Proxy admin panel to Next.js server (with HTTP Basic Auth)
    location /admin {
        auth_basic "Admin Area";
        auth_basic_user_file /etc/nginx/.htpasswd;
        
        proxy_pass http://localhost:${config.serverPort};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Everything else goes to Next.js server (including the root /)
    location / {
        proxy_pass http://localhost:${config.serverPort};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
`;
}

function deployServer() {
  const config = loadConfig();
  const dryRun = process.argv.includes('--dry-run');
  
  if (dryRun) {
    console.log('🧪 DRY RUN MODE - No files will be uploaded or services modified');
  }
  
  console.log('🚀 Starting Next.js server deployment...');
  
  try {
    // Build the Next.js application
    console.log('📦 Building Next.js application...');
    if (!dryRun) {
      execSync('npm run build', { stdio: 'inherit' });
    }
    
    // Check if database exists
    const dbPath = path.join(process.cwd(), 'database.db');
    if (!fs.existsSync(dbPath)) {
      console.log('⚠️  Warning: database.db not found. Run "npm run setup" first or create the database manually on the server.');
    }
    
    if (dryRun) {
      console.log('📋 DRY RUN: Would perform the following actions:');
      console.log(`📋 1. Build Next.js application locally`);
      console.log(`📋 2. Copy static files to: ${config.frontendPath}`);
      console.log(`📋 3. Copy application files to: ${config.backendPath}`);
      console.log(`📋 4. Copy/initialize database at: ${config.dbPath}`);
      console.log(`📋 5. Install Node.js dependencies on server`);
      console.log(`📋 6. Create systemd service: ${config.serviceName} (user: ${config.backendUser})`);
      console.log(`📋 7. Start/restart service on port: ${config.serverPort}`);
      console.log(`📋 8. Generate nginx config (install manually)`);
      console.log('📋 DRY RUN completed.');
      console.log('\\n💡 Note: Run "npm run server:setup" first if this is your initial deployment.');
      return;
    }
    
    const sshBase = `ssh -i ${config.privateKeyPath} ${config.username}@${config.host}`;
    const scpBase = `scp -i ${config.privateKeyPath}`;
    
    // Check if initial server setup has been completed
    console.log('🔍 Checking server setup...');
    try {
      const userCheck = execSync(`${sshBase} "id ${config.backendUser} >/dev/null 2>&1 && echo 'user_exists' || echo 'user_missing'"`, { encoding: 'utf-8' });
      const nodeCheck = execSync(`${sshBase} "node --version >/dev/null 2>&1 && echo 'node_exists' || echo 'node_missing'"`, { encoding: 'utf-8' });
      const dirCheck = execSync(`${sshBase} "test -d ${config.backendPath} && echo 'dir_exists' || echo 'dir_missing'"`, { encoding: 'utf-8' });
      
      if (userCheck.includes('user_missing') || nodeCheck.includes('node_missing') || dirCheck.includes('dir_missing')) {
        console.log('❌ Server setup incomplete. Please run initial setup first:');
        console.log('   npm run server:setup');
        console.log('\\nMissing:');
        if (userCheck.includes('user_missing')) console.log(`   - User: ${config.backendUser}`);
        if (nodeCheck.includes('node_missing')) console.log('   - Node.js installation');
        if (dirCheck.includes('dir_missing')) console.log(`   - Directory: ${config.backendPath}`);
        process.exit(1);
      }
      console.log('✅ Server setup verified');
    } catch (error) {
      console.log('⚠️  Could not verify server setup, proceeding anyway...');
    }
    
    // Copy static files to frontend directory
    console.log('📄 Copying static files...');
    // Copy built static files from .next/static and public
    const tempStaticDir = 'temp-static';
    if (fs.existsSync(tempStaticDir)) {
      fs.rmSync(tempStaticDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempStaticDir);
    
    // Copy static assets
    if (fs.existsSync('public')) {
      execSync(`cp -r public/* ${tempStaticDir}/`, { stdio: 'inherit' });
    }
    if (fs.existsSync('.next/static')) {
      fs.mkdirSync(`${tempStaticDir}/_next`, { recursive: true });
      execSync(`cp -r .next/static ${tempStaticDir}/_next/`, { stdio: 'inherit' });
    }
    
    try {
      execSync(`rsync -avz --delete -e "ssh -i ${config.privateKeyPath}" temp-static/ ${config.username}@${config.host}:${config.frontendPath}/`, { stdio: 'inherit' });
      // Fix ownership after rsync
      execSync(`${sshBase} "sudo chown -R ${config.frontendUser}:${config.frontendUser} ${config.frontendPath}"`, { stdio: 'inherit' });
    } catch (error) {
      console.log('Using tar fallback for static files...');
      execSync(`cd temp-static && tar czf - . | ${sshBase} "cd ${config.frontendPath} && sudo tar xzf - && sudo chown -R ${config.frontendUser}:${config.frontendUser} ."`, { stdio: 'inherit', shell: true });
    }
    
    // Clean up temp directory
    if (fs.existsSync('temp-static')) {
      fs.rmSync('temp-static', { recursive: true, force: true });
    }
    
    // Copy application files to backend directory
    console.log('🔧 Copying application files...');
    const filesToCopy = [
      '.next',
      'src',
      'public',
      'package.json',
      'package-lock.json',
      'next.config.js',
      'scripts/init-production-db.js'
    ];
    
    // Create temp directory for backend files
    const tempBackendDir = 'temp-backend';
    if (fs.existsSync(tempBackendDir)) {
      fs.rmSync(tempBackendDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempBackendDir);
    
    // Copy files to temp directory
    filesToCopy.forEach(file => {
      if (fs.existsSync(file)) {
        const stat = fs.statSync(file);
        if (stat.isDirectory()) {
          execSync(`cp -r ${file} ${tempBackendDir}/`, { stdio: 'inherit' });
        } else {
          // Handle files with subdirectories
          const destDir = path.dirname(path.join(tempBackendDir, file));
          if (!fs.existsSync(destDir)) {
            fs.mkdirSync(destDir, { recursive: true });
          }
          execSync(`cp ${file} ${tempBackendDir}/${file}`, { stdio: 'inherit' });
        }
      }
    });
    
    // Create simple server.js for production
    const serverJs = `const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = process.env.PORT || ${config.serverPort};

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  }).listen(port, (err) => {
    if (err) throw err;
    console.log(\`> Ready on http://\${hostname}:\${port}\`);
  });
});
`;
    fs.writeFileSync(path.join(tempBackendDir, 'server.js'), serverJs);
    
    // Copy backend files to server
    try {
      execSync(`rsync -avz --delete -e "ssh -i ${config.privateKeyPath}" ${tempBackendDir}/ ${config.username}@${config.host}:${config.backendPath}/`, { stdio: 'inherit' });
      // Fix ownership after rsync
      execSync(`${sshBase} "sudo chown -R ${config.backendUser}:${config.backendUser} ${config.backendPath}"`, { stdio: 'inherit' });
    } catch (error) {
      console.log('Using tar fallback for backend files...');
      execSync(`cd ${tempBackendDir} && tar czf - . | ${sshBase} "cd ${config.backendPath} && sudo tar xzf - && sudo chown -R ${config.backendUser}:${config.backendUser} ."`, { stdio: 'inherit', shell: true });
    }
    
    // Clean up temp directory
    fs.rmSync(tempBackendDir, { recursive: true, force: true });
    
    // Handle database - preserve production database if it exists
    console.log('🗄️  Checking database setup...');
    
    // Check if production database already exists
    let productionDbExists = false;
    try {
      execSync(`${sshBase} "test -f ${config.dbPath}"`, { stdio: 'pipe' });
      productionDbExists = true;
      console.log('✅ Production database exists, preserving existing data');
    } catch (error) {
      console.log('📝 No production database found');
    }
    
    if (productionDbExists) {
      // Production database exists - preserve it, just ensure proper ownership
      console.log('🔒 Preserving existing production database');
      execSync(`${sshBase} "sudo chown ${config.backendUser}:${config.backendUser} ${config.dbPath}"`, { stdio: 'inherit' });
    } else if (fs.existsSync(dbPath)) {
      // No production database but we have a local one - copy it
      console.log('📤 Copying local database to production...');
      execSync(`${scpBase} ${dbPath} ${config.username}@${config.host}:${config.dbPath}`, { stdio: 'inherit' });
      execSync(`${sshBase} "sudo chown ${config.backendUser}:${config.backendUser} ${config.dbPath}"`, { stdio: 'inherit' });
    } else {
      // No database anywhere - initialize new one on server
      console.log('🆕 Initializing new database on server...');
      execSync(`${sshBase} "cd ${config.backendPath} && sudo -u ${config.backendUser} DATABASE_PATH=${config.dbPath} node scripts/init-production-db.js"`, { stdio: 'inherit' });
    }
    
    // Install dependencies on server
    console.log('📥 Installing dependencies on server...');
    
    // First, let's check what's currently available on the server
    console.log('🔍 Checking current server environment...');
    try {
      console.log('Testing SSH connection...');
      const userCheck = execSync(`${sshBase} "whoami"`, { encoding: 'utf-8' });
      console.log('Remote user:', userCheck.trim());
      
      const pathCheck = execSync(`${sshBase} "echo \\$PATH"`, { encoding: 'utf-8' });
      console.log('Remote PATH:', pathCheck.trim());
      
      const npmCheck = execSync(`${sshBase} "which npm || echo 'npm not found'"`, { encoding: 'utf-8' });
      console.log('Remote npm:', npmCheck.trim());
      
      const nodeCheck = execSync(`${sshBase} "which node || echo 'node not found'"`, { encoding: 'utf-8' });
      console.log('Remote node:', nodeCheck.trim());
      
      // Test if they actually work
      const npmTest = execSync(`${sshBase} "npm --version || echo 'npm version failed'"`, { encoding: 'utf-8' });
      console.log('Remote npm test:', npmTest.trim());
      
      const nodeTest = execSync(`${sshBase} "node --version || echo 'node version failed'"`, { encoding: 'utf-8' });
      console.log('Remote node test:', nodeTest.trim());
      
      // If both npm and node are working, we can skip the complex detection
      if (npmTest.trim() !== 'npm version failed' && nodeTest.trim() !== 'node version failed' && 
          npmCheck.trim() === '/usr/bin/npm' && nodeCheck.trim() === '/usr/bin/node') {
        console.log('✅ npm and node already working - will use direct paths');
        // Create the node-path.txt file directly
        execSync(`${sshBase} "echo '/usr/bin/node' > /tmp/node-path.txt"`, { stdio: 'inherit' });
        
        // Run npm install directly
        console.log('📥 Running npm install with detected paths...');
        try {
          execSync(`${sshBase} "cd ${config.backendPath} && /usr/bin/npm ci --only=production"`, { stdio: 'inherit' });
          console.log('✅ npm install completed successfully');
          
          // Skip the complex detection script
          console.log('⚙️  Creating systemd service...');
          const serviceContent = createSystemdService(config, '/usr/bin/node');
          const tempServiceFile = 'temp-service.txt';
          fs.writeFileSync(tempServiceFile, serviceContent);
          execSync(`${scpBase} ${tempServiceFile} ${config.username}@${config.host}:/tmp/${config.serviceName}.service`, { stdio: 'inherit' });
          execSync(`${sshBase} "sudo mv /tmp/${config.serviceName}.service /etc/systemd/system/ && sudo systemctl daemon-reload && rm -f /tmp/node-path.txt"`, { stdio: 'inherit' });
          fs.unlinkSync(tempServiceFile);
          
          // Start service and skip the rest
          console.log('🔄 Starting service...');
          execSync(`${sshBase} "sudo systemctl enable ${config.serviceName} && sudo systemctl restart ${config.serviceName}"`, { stdio: 'inherit' });
          
          console.log('✅ Checking service status...');
          execSync(`${sshBase} "sudo systemctl status ${config.serviceName} --no-pager"`, { stdio: 'inherit' });
          
          // Generate nginx config
          console.log('🌐 Generating nginx configuration...');
          const nginxConfig = createNginxConfig(config);
          fs.writeFileSync('nginx-site-config.txt', nginxConfig);
          console.log('📝 Nginx configuration saved to: nginx-site-config.txt');
          
          console.log('🎉 Deployment completed successfully with direct npm/node paths!');
          return;
        } catch (directError) {
          console.log('❌ Direct npm install failed, falling back to detection script');
          console.log('Error:', directError.message);
        }
      }
    } catch (e) {
      console.log('❌ Could not check server environment:', e.message);
    }
    
    // Create a temporary script file to avoid complex quoting issues
    const installScript = `#!/bin/bash
# Debug mode - don't exit on error initially  
set +e

echo "=== NPM Detection Debug Script Started ==="
echo "Current user: $(whoami)"
echo "Current directory: $(pwd)"
echo "Initial PATH: $PATH"

# Find npm path - check common locations including NVM and system-wide
NPM_PATH=""

# Try which npm first (works if in PATH)  
# Refresh PATH to include newly installed npm
export PATH="/usr/bin:/usr/local/bin:$PATH"

echo "Testing command -v npm..."
if command -v npm >/dev/null 2>&1; then
  NPM_PATH=$(which npm)
  echo "Found npm via which: $NPM_PATH"
else
  echo "npm not in PATH, checking common locations..."
  echo "command -v npm returned: $(command -v npm 2>&1 || echo 'failed')"
  
  # Check standard locations first (system-wide installations)
  for path in /usr/bin/npm /usr/local/bin/npm; do
    if [ -f "$path" ] && [ -x "$path" ]; then
      # Test if npm actually works
      if "$path" --version >/dev/null 2>&1; then
        NPM_PATH=$path
        echo "Found working system npm at: $NPM_PATH"
        break
      else
        echo "Found npm at $path but it is not working"
      fi
    fi
  done
  
  # If not found, search NVM directories more explicitly
  if [ -z "$NPM_PATH" ]; then
    echo "Searching NVM directories..."
    if [ -d "/root/.nvm/versions/node" ]; then
      for nodedir in /root/.nvm/versions/node/v*; do
        if [ -f "$nodedir/bin/npm" ] && [ -x "$nodedir/bin/npm" ]; then
          # Test if this npm works
          if "$nodedir/bin/npm" --version >/dev/null 2>&1; then
            NPM_PATH=$nodedir/bin/npm
            echo "Found working npm in NVM at: $NPM_PATH"
            break
          else
            echo "Found npm at $nodedir/bin/npm but it is not working - symlink/permission issue"
          fi
        fi
      done
    fi
    
    # Also check user home NVM
    if [ -z "$NPM_PATH" ] && [ -d "$HOME/.nvm/versions/node" ]; then
      for nodedir in $HOME/.nvm/versions/node/v*; do
        if [ -f "$nodedir/bin/npm" ] && [ -x "$nodedir/bin/npm" ]; then
          # Test if this npm works
          if "$nodedir/bin/npm" --version >/dev/null 2>&1; then
            NPM_PATH=$nodedir/bin/npm
            echo "Found working npm in user NVM at: $NPM_PATH"
            break
          else
            echo "Found npm at $nodedir/bin/npm but it is not working"
          fi
        fi
      done
    fi
  fi
fi

# If still not found, try to source NVM and use it
if [ -z "$NPM_PATH" ] && [ -f "/root/.nvm/nvm.sh" ]; then
  echo "Trying to source NVM environment..."
  source /root/.nvm/nvm.sh
  if command -v npm >/dev/null 2>&1; then
    NPM_PATH=$(which npm)
    echo "Found npm via NVM sourcing: $NPM_PATH"
  fi
fi

if [ -z "$NPM_PATH" ] || [ ! -f "$NPM_PATH" ]; then
  echo "Error: npm not found or not working. Debugging info:"
  echo "PATH: $PATH"
  echo "which npm result: $(which npm 2>/dev/null || echo 'not found')"
  echo "command -v npm result: $(command -v npm 2>/dev/null || echo 'not found')"
  echo ""
  echo "Checked locations:"
  echo "- /usr/bin/npm: $([ -f /usr/bin/npm ] && echo 'exists' || echo 'not found')"
  echo "- /usr/local/bin/npm: $([ -f /usr/local/bin/npm ] && echo 'exists' || echo 'not found')"
  echo "- /root/.nvm/versions/node/*/bin/npm"
  echo "- $HOME/.nvm/versions/node/*/bin/npm"
  echo "- NVM sourcing from /root/.nvm/nvm.sh"
  
  # List what's actually in /usr/bin
  echo ""
  echo "/usr/bin contents related to node/npm:"
  ls -la /usr/bin/ | grep -E "(node|npm)" || echo "No node/npm files in /usr/bin"
  
  ls -la /root/.nvm/versions/node/ 2>/dev/null || echo "NVM directory not found"
  if [ -d "/root/.nvm/versions/node/v22.19.0" ]; then
    echo "Node v22.19.0 directory contents:"
    ls -la /root/.nvm/versions/node/v22.19.0/bin/
  fi
  exit 1
fi

echo "Using npm at: $NPM_PATH"
echo "NPM_PATH is: '$NPM_PATH'"
echo "NPM_PATH length: \${#NPM_PATH}"

# Now enable strict error checking for the installation
set -e

# Install dependencies
cd ${config.backendPath}
if sudo -u ${config.backendUser} test -x "$NPM_PATH"; then
  echo "Running npm as user: ${config.backendUser}"
  sudo -u ${config.backendUser} "$NPM_PATH" ci --only=production
else
  echo "npm not accessible by ${config.backendUser}, running as root and fixing ownership"
  "$NPM_PATH" ci --only=production
  chown -R ${config.backendUser}:${config.backendUser} node_modules package-lock.json
fi

# Find Node.js path for systemd service
# Prefer system-wide Node.js for service user compatibility
NODE_PATH=""

# First try system-wide installations (accessible to service user)
for path in /usr/bin/node /usr/local/bin/node; do
  if [ -f "$path" ] && [ -x "$path" ]; then
    NODE_PATH=$path
    echo "Found system-wide Node.js at: $NODE_PATH"
    break
  fi
done

# If no system-wide Node.js, fall back to NVM path (will need permissions fix)
if [ -z "$NODE_PATH" ] && [ -f "${NPM_PATH}" ]; then
  NODE_DIR=$(dirname "$NPM_PATH")
  if [ -f "$NODE_DIR/node" ]; then
    NODE_PATH="$NODE_DIR/node"
    echo "Using NVM Node.js at: $NODE_PATH (may need permission adjustments)"
  fi
fi

if [ -z "$NODE_PATH" ]; then
  echo "Error: Node.js executable not found"
  exit 1
fi

echo "Using Node.js at: $NODE_PATH for systemd service"
echo "$NODE_PATH" > /tmp/node-path.txt
`;

    // Write script to temp file and execute it
    const tempScript = 'temp-install-deps.sh';
    require('fs').writeFileSync(tempScript, installScript);
    
    try {
      console.log('📤 Uploading npm detection script...');
      execSync(`${scpBase} ${tempScript} ${config.username}@${config.host}:/tmp/install-deps.sh`, { stdio: 'inherit' });
      
      console.log('🔍 Running npm detection and installation script...');
      
      // First run the script to see its output
      console.log('📋 Script output:');
      try {
        execSync(`${sshBase} "chmod +x /tmp/install-deps.sh && /tmp/install-deps.sh"`, { stdio: 'inherit' });
        console.log('✅ Script completed successfully');
      } catch (scriptError) {
        console.error('❌ npm detection script failed. Attempting to get script output...');
        try {
          const output = execSync(`${sshBase} "cat /tmp/install-deps.sh"`, { encoding: 'utf-8' });
          console.log('📝 Script contents were:');
          console.log(output.substring(0, 500) + '...');
        } catch (e) {
          console.log('Could not read script contents');
        }
        
        try {
          const logOutput = execSync(`${sshBase} "bash -x /tmp/install-deps.sh 2>&1 || true"`, { encoding: 'utf-8' });
          console.log('📋 Script execution trace:');
          console.log(logOutput);
        } catch (e) {
          console.log('Could not get script execution trace');
        }
        throw scriptError;
      } finally {
        // Clean up script on server
        execSync(`${sshBase} "rm -f /tmp/install-deps.sh"`, { stdio: 'inherit' });
      }
    } finally {
      // Clean up local temp file
      if (require('fs').existsSync(tempScript)) {
        require('fs').unlinkSync(tempScript);
      }
    }
    
    // Create systemd service with detected Node.js path
    console.log('⚙️  Creating systemd service...');
    
    // Get the Node.js path that was detected during npm installation
    let nodePathResult = '/usr/bin/node'; // Default fallback
    try {
      nodePathResult = execSync(`${sshBase} "cat /tmp/node-path.txt"`, { encoding: 'utf-8' }).trim();
      console.log(`📍 Using detected Node.js path for service: ${nodePathResult}`);
    } catch (error) {
      console.log('⚠️  Could not read detected Node.js path, using default:', nodePathResult);
      console.log('Error was:', error.message);
      
      // Try to find Node.js manually as backup
      try {
        const backupNodePath = execSync(`${sshBase} "which node 2>/dev/null || echo '/usr/bin/node'"`, { encoding: 'utf-8' }).trim();
        if (backupNodePath && backupNodePath !== '/usr/bin/node') {
          nodePathResult = backupNodePath;
          console.log(`📍 Found backup Node.js path: ${nodePathResult}`);
        }
      } catch (e) {
        console.log('Could not find backup Node.js path, using default');
      }
    }
    
    const serviceContent = createSystemdService(config, nodePathResult);
    const tempServiceFile = 'temp-service.txt';
    fs.writeFileSync(tempServiceFile, serviceContent);
    execSync(`${scpBase} ${tempServiceFile} ${config.username}@${config.host}:/tmp/${config.serviceName}.service`, { stdio: 'inherit' });
    execSync(`${sshBase} "sudo mv /tmp/${config.serviceName}.service /etc/systemd/system/ && sudo systemctl daemon-reload && rm -f /tmp/node-path.txt"`, { stdio: 'inherit' });
    fs.unlinkSync(tempServiceFile);
    
    // Start/restart service
    console.log('🔄 Starting service...');
    execSync(`${sshBase} "sudo systemctl enable ${config.serviceName} && sudo systemctl restart ${config.serviceName}"`, { stdio: 'inherit' });
    
    // Check service status
    console.log('✅ Checking service status...');
    execSync(`${sshBase} "sudo systemctl status ${config.serviceName} --no-pager"`, { stdio: 'inherit' });
    
    // Generate nginx config
    console.log('🌐 Generating nginx configuration...');
    const nginxConfig = createNginxConfig(config);
    fs.writeFileSync('nginx-site-config.txt', nginxConfig);
    console.log('📝 Nginx configuration saved to: nginx-site-config.txt');
    
    console.log('\\n🎉 Server deployment completed successfully!');
    console.log('\\n📋 Deployment Summary:');
    console.log(`👤 Backend service user: ${config.backendUser}`);
    console.log(`📁 Frontend files: ${config.frontendPath} (${config.frontendUser})`);
    console.log(`📁 Backend files: ${config.backendPath} (${config.backendUser})`);
    console.log(`🗄️  Database: ${config.dbPath} (${config.backendUser})`);
    console.log(`🔧 Service: ${config.serviceName} running on port ${config.serverPort}`);
    console.log('\\n📋 Next steps:');
    console.log('1. Install nginx if not already installed: sudo apt install nginx');
    console.log('2. Copy nginx-site-config.txt to /etc/nginx/sites-available/your-site');
    console.log('3. Enable the site: sudo ln -s /etc/nginx/sites-available/your-site /etc/nginx/sites-enabled/');
    console.log('4. Test nginx config: sudo nginx -t');
    console.log('5. Reload nginx: sudo systemctl reload nginx');
    console.log('6. Update your-domain.com in the nginx config with your actual domain');
    console.log('\\n🔗 Admin panel will be available at: http://your-domain.com/admin');
    console.log('🔗 API endpoints available at: http://your-domain.com/api/*');
    
  } catch (error) {
    console.error('❌ Deployment failed:', error.message);
    console.log('\\n🔍 Troubleshooting:');
    console.log('1. Check SSH key configuration');
    console.log('2. Verify server details in deploy-config.json');
    console.log('3. Ensure user has sudo privileges');
    console.log('4. Check if Node.js is installed on server');
    process.exit(1);
  }
}

deployServer();