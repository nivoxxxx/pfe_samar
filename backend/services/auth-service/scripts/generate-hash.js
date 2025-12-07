/**
 * Generate password hash script
 * Run from auth-service directory: node scripts/generate-hash.js [password]
 */

import bcrypt from 'bcrypt';

const password = process.argv[2] || 'password123';
const saltRounds = 10;

bcrypt.hash(password, saltRounds).then((hash) => {
  console.log('\n✅ Password hash generated:');
  console.log('Password:', password);
  console.log('Hash:', hash);
  console.log('\n📝 Add this to your .env file:');
  console.log(`SAMPLE_USER_HASH=${hash}\n`);
}).catch((error) => {
  console.error('❌ Error generating hash:', error);
  console.error('\n💡 Make sure bcrypt is installed:');
  console.error('  npm install\n');
  process.exit(1);
});

