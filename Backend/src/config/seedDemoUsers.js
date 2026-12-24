import { User } from '../models/User.js';

const DEMO_ACCOUNTS = [
  {
    name: 'Demo User',
    email: 'demo@authvault.com',
    password: 'demo1234',
    role: 'user',
    isVerified: true,
  },
  {
    name: 'Demo Admin',
    email: 'admin@authvault.com',
    password: 'admin1234',
    role: 'admin',
    isVerified: true,
  },
];

/**
 * Ensure verified demo accounts exist so evaluators can test login and authorization immediately.
 */
export async function seedDemoUsers() {
  for (const account of DEMO_ACCOUNTS) {
    const existing = await User.findOne({ email: account.email });
    if (!existing) {
      await User.create(account);
      console.log(`Seeded demo account: ${account.email} (${account.role})`);
    }
  }
}
