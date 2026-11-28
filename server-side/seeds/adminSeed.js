import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

/**
 * Idempotently provision the root Administrator account from environment variables.
 * Never logs sensitive credentials.
 */
export async function seedAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = (process.env.ADMIN_NAME || 'Campus Administrator').trim();

  if (!adminEmail || !adminPassword) {
    console.warn('ADMIN_EMAIL or ADMIN_PASSWORD missing in environment; skipping admin seed.');
    return null;
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    return existing;
  }

  const admin = await User.create({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    organizationName: 'Campus Administration',
    status: 'active',
  });

  console.log(`Root Admin account provisioned for ${admin.email}`);
  return admin;
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  (async () => {
    try {
      await connectDB();
      const admin = await seedAdmin();
      if (admin) {
        console.log('Admin seed check completed cleanly.');
      }
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Admin seed failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    }
  })();
}
