require('dotenv').config({ path: '../.env' });

const checks = [
  {
    name: 'NODE_ENV is production',
    pass: process.env.NODE_ENV === 'production',
  },
  {
    name: 'SESSION_SECRET is set and >= 32 characters',
    pass: !!(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32),
  },
  {
    name: 'FIELD_ENCRYPTION_KEY is 64 hex characters',
    pass: !!(process.env.FIELD_ENCRYPTION_KEY && /^[0-9a-f]{64}$/i.test(process.env.FIELD_ENCRYPTION_KEY)),
  },
  {
    name: 'GEMINI_API_KEY is set (no VITE_ prefix)',
    pass: !!(process.env.GEMINI_API_KEY && !process.env.VITE_GEMINI_API_KEY),
  },
  {
    name: 'ALLOWED_ORIGIN is not localhost',
    pass: !!(process.env.ALLOWED_ORIGIN && !process.env.ALLOWED_ORIGIN.includes('localhost')),
  },
  {
    name: 'CAREAI_ADMIN_EMAIL is set',
    pass: !!process.env.CAREAI_ADMIN_EMAIL,
  },
  {
    name: 'SMTP_USER is configured',
    pass: !!process.env.SMTP_USER,
  },
];

let failed = 0;
console.log('\nCareAI Pre-Deploy Security Check\n' + '='.repeat(36));
checks.forEach(c => {
  const icon = c.pass ? '✓' : '✗';
  console.log(`${icon}  ${c.name}`);
  if (!c.pass) failed++;
});

if (failed > 0) {
  console.error(`\n${failed} check(s) failed. Fix before deploying to production.\n`);
  process.exit(1);
} else {
  console.log('\nAll checks passed. Safe to deploy.\n');
}
