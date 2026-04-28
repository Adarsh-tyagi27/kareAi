
const { createUser, getUserByEmail, runSql } = require('./server/database');

async function seed() {
  try {
    console.log('Seeding sample user...');
    const email = 'test@example.com';
    const existing = await getUserByEmail(email);
    
    if (existing) {
      console.log('Sample user already exists.');
      // Ensure email is verified
      await runSql('UPDATE users SET email_verified = 1 WHERE id = ?', [existing.id]);
      process.exit(0);
    }

    const user = await createUser({
      name: 'Sample User',
      email: email,
      password: 'Password123!'
    });

    // Verify the email automatically
    await runSql('UPDATE users SET email_verified = 1 WHERE id = ?', [user.id]);

    console.log('Sample user created: test@example.com / Password123!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding user:', err);
    process.exit(1);
  }
}

seed();
