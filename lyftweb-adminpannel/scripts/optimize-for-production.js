const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Define patterns to search for
const patterns = [
  {
    // Match console.log statements
    regex: /console\.log\([^)]*\);?/g,
    replacement: ''
  },
  {
    // Conditionally wrap any remaining console logs with NODE_ENV check
    regex: /(console\.(log|error|warn|info|debug)\((?:[^)(]|\([^)(]*\))*\))/g,
    replacement: 'process.env.NODE_ENV !== "production" && $1'
  }
];

// Files to exclude
const excludeDirs = [
  'node_modules',
  '.next',
  'out',
  'scripts',
  '.git',
  '.github',
  'public'
];

// File extensions to process
const extensions = ['.js', '.jsx', '.ts', '.tsx'];

// Get all files recursively
function getAllFiles() {
  const srcDir = path.resolve(__dirname, '../src');
  
  return glob.sync(`${srcDir}/**/*+(${extensions.join('|')})`, {
    ignore: excludeDirs.map(dir => `${srcDir}/${dir}/**/*`)
  });
}

// Process a file
function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Apply each pattern
  for (const pattern of patterns) {
    const originalContent = content;
    content = content.replace(pattern.regex, pattern.replacement);
    if (content !== originalContent) {
      modified = true;
    }
  }
  
  // Write back if modified
  if (modified) {
    console.log(`Optimized: ${path.relative(process.cwd(), filePath)}`);
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  }
  
  return false;
}

// Main function
function main() {
  console.log('🔍 Optimizing code for production...');
  
  // Get all files
  const files = getAllFiles();
  console.log(`Found ${files.length} files to check.`);
  
  // Process each file
  let modifiedCount = 0;
  for (const filePath of files) {
    if (processFile(filePath)) {
      modifiedCount++;
    }
  }
  
  console.log(`✅ Optimization complete! Modified ${modifiedCount} files.`);
}

// Run the script
main(); 