import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error('Usage: node src/scripts/promoteAdmin.js <user-email>');
  process.exit(1);
}

async function run() {
  await connectDatabase(env.mongodbUri);
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role: 'admin' } },
    { new: true }
  ).lean();

  if (!user) {
    console.error(`No user found with email: ${email}`);
    process.exitCode = 1;
  } else {
    console.log(`Promoted ${user.email} (${user.name}) to role: ${user.role}`);
  }
  await disconnectDatabase();
}

run().catch((err) => {
  console.error('Failed to promote user:', err);
  process.exit(1);
});
