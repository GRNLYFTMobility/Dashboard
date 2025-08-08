const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Check if vercel.json exists
if (!fs.existsSync(path.join(process.cwd(), 'vercel.json'))) {
  console.error('❌ vercel.json not found. Cannot deploy without proper configuration.');
  process.exit(1);
}

// Run the optimization script first
console.log('🔍 Running optimization script...');
try {
  execSync('npm run optimize', { stdio: 'inherit' });
} catch (error) {
  console.error('❌ Optimization failed:', error);
  process.exit(1);
}

// Build the project
console.log('🏗️ Building the project...');
try {
  execSync('next build', { stdio: 'inherit' });
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}

// Deploy to Vercel
console.log('🚀 Deploying to Vercel...');
try {
  // Run vercel with production flag
  execSync('vercel --prod', { stdio: 'inherit' });
  console.log('✅ Deployment complete!');
} catch (error) {
  console.error('❌ Deployment failed:', error);
  process.exit(1);
} 