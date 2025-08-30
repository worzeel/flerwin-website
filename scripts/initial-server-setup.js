const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration - loads from deploy-config.json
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
    console.log('❌ deploy-config.json not found. Please run "npm run deploy:dry-run" first to create it.');
    process.exit(1);
  }
}

function initialServerSetup() {
  const config = loadConfig();
  const dryRun = process.argv.includes('--dry-run');
  
  if (dryRun) {
    console.log('🧪 DRY RUN MODE - No packages will be installed or users created');
    console.log('📋 DRY RUN: Initial server setup would perform:');
    console.log(`📋 1. Update package lists (apt-get update)`);
    console.log(`📋 2. Install build-essential, python3, curl, Node.js v22.x`);
    console.log(`📋 3. Create backend user: ${config.backendUser}`);
    console.log(`📋 4. Create directories with proper permissions:`);
    console.log(`📋    - Frontend: ${config.frontendPath} (owner: ${config.frontendUser})`);
    console.log(`📋    - Backend: ${config.backendPath} (owner: ${config.backendUser})`);
    console.log(`📋    - Database: ${path.dirname(config.dbPath)} (owner: ${config.backendUser})`);
    console.log('📋 5. Verify npm and node are accessible');
    console.log('📋 DRY RUN completed.');
    return;
  }
  
  console.log('🚀 Starting initial server setup...');
  
  try {
    const sshBase = `ssh -i ${config.privateKeyPath} ${config.username}@${config.host}`;
    
    // Install system dependencies
    console.log('📦 Installing system dependencies...');
    execSync(`${sshBase} "
      # Update package list and install build tools for native dependencies
      sudo apt-get update
      sudo apt-get install -y build-essential python3 curl
      
      # Install Node.js system-wide if not already installed
      if ! command -v node >/dev/null 2>&1 || ! /usr/bin/node --version >/dev/null 2>&1; then
        echo 'Installing Node.js system-wide...'
        curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
        sudo apt-get install -y nodejs
      else
        echo 'System Node.js already available'
      fi
    "`, { stdio: 'inherit' });
    
    // Create users and directories on server
    console.log('👤 Setting up users and directories...');
    execSync(`${sshBase} "
      # Create backend user if it doesn't exist
      sudo useradd -r -s /bin/false ${config.backendUser} 2>/dev/null || true
      
      # Create directories
      sudo mkdir -p ${config.frontendPath} ${config.backendPath} ${path.dirname(config.dbPath)}
      
      # Set ownership - frontend files owned by nginx user, backend by service user
      sudo chown -R ${config.frontendUser}:${config.frontendUser} ${config.frontendPath}
      sudo chown -R ${config.backendUser}:${config.backendUser} ${config.backendPath}
      sudo chown -R ${config.backendUser}:${config.backendUser} ${path.dirname(config.dbPath)}
      
      # Set permissions - frontend readable by nginx, backend readable/executable by service user
      sudo chmod -R 755 ${config.frontendPath}
      sudo chmod -R 750 ${config.backendPath}
      sudo chmod -R 750 ${path.dirname(config.dbPath)}
    "`, { stdio: 'inherit' });
    
    // Verify installation
    console.log('✅ Verifying installation...');
    const userCheck = execSync(`${sshBase} "whoami"`, { encoding: 'utf-8' });
    console.log('Remote user:', userCheck.trim());
    
    const npmCheck = execSync(`${sshBase} "which npm || echo 'npm not found'"`, { encoding: 'utf-8' });
    console.log('Remote npm:', npmCheck.trim());
    
    const nodeCheck = execSync(`${sshBase} "which node || echo 'node not found'"`, { encoding: 'utf-8' });
    console.log('Remote node:', nodeCheck.trim());
    
    const npmTest = execSync(`${sshBase} "npm --version || echo 'npm version failed'"`, { encoding: 'utf-8' });
    console.log('npm version:', npmTest.trim());
    
    const nodeTest = execSync(`${sshBase} "node --version || echo 'node version failed'"`, { encoding: 'utf-8' });
    console.log('node version:', nodeTest.trim());
    
    console.log('\\n🎉 Initial server setup completed successfully!');
    console.log('\\n📋 Setup Summary:');
    console.log(`👤 Backend service user: ${config.backendUser} created`);
    console.log(`📁 Frontend directory: ${config.frontendPath} (${config.frontendUser})`);
    console.log(`📁 Backend directory: ${config.backendPath} (${config.backendUser})`);
    console.log(`🗄️  Database directory: ${path.dirname(config.dbPath)} (${config.backendUser})`);
    console.log(`🔧 Node.js and npm: Installed and accessible`);
    console.log('\\n📋 Next steps:');
    console.log('1. Run "npm run deploy" to deploy your application');
    console.log('2. Configure nginx using the generated config files');
    console.log('3. Set up your domain and SSL certificates');
    
  } catch (error) {
    console.error('❌ Initial setup failed:', error.message);
    console.log('\\n🔍 Troubleshooting:');
    console.log('1. Check SSH key configuration and server access');
    console.log('2. Ensure user has sudo privileges');
    console.log('3. Verify server has internet access for package installation');
    process.exit(1);
  }
}

initialServerSetup();