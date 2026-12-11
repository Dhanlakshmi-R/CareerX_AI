/**
 * Admin account provisioning script (idempotent).
 *
 * Credentials come from the environment so no plaintext password is stored in
 * source control:
 *   ADMIN_EMAIL (default: admincareerx@gmail.com)
 *   ADMIN_PASSWORD (required)
 *   ADMIN_NAME (optional)
 *   ADMIN_FORCE_PASSWORD_UPDATE=true (optional, rotates an existing password)
 *
 * The password is hashed by the User model's existing bcrypt pre-save hook.
 *
 * Run from the backend folder: node scripts/provisionAdmin.js
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/User.js';

dotenv.config();

const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || 'admincareerx@gmail.com')
  .trim()
  .toLowerCase();
const ADMIN_NAME = String(process.env.ADMIN_NAME || 'CareerX Administrator').trim();
const FORCE_PASSWORD_UPDATE = process.env.ADMIN_FORCE_PASSWORD_UPDATE === 'true';

async function provisionAdmin() {
  const mongoUri = process.env.MONGO_URI;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!mongoUri) {
    console.error('MONGO_URI is not configured in environment variables');
    process.exit(1);
  }

  if (!adminPassword) {
    console.error('ADMIN_PASSWORD is not configured in environment variables');
    console.error('Set ADMIN_PASSWORD in backend/.env (never commit it).');
    process.exit(1);
  }

  if (adminPassword.length < 8) {
    console.error('ADMIN_PASSWORD must be at least 8 characters long');
    process.exit(1);
  }

  try {
    mongoose.set('strictQuery', true);
    mongoose.set('sanitizeFilter', true);

    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log('Connected to MongoDB');

    const existing = await User.findOne({ email: ADMIN_EMAIL }).select('+password +tokenVersion');

    if (!existing) {
      const admin = await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: adminPassword,
        role: 'admin',
        status: 'active',
      });
      console.log('Admin account created');
      console.log(`  Email: ${admin.email}`);
      console.log(`  Role: ${admin.role}`);
      console.log(`  ID: ${admin._id}`);
    } else if (existing.role !== 'admin') {
      console.error('A non-admin account already uses this email. Refusing to escalate it.');
      console.error('Use a different ADMIN_EMAIL or resolve the account manually.');
      process.exitCode = 1;
    } else {
      const passwordMatches = await bcrypt.compare(adminPassword, existing.password);

      if (!passwordMatches) {
        if (!FORCE_PASSWORD_UPDATE) {
          console.error('Admin exists but the password differs.');
          console.error('Set ADMIN_FORCE_PASSWORD_UPDATE=true to rotate it intentionally.');
          process.exitCode = 1;
        } else {
          existing.password = adminPassword; // hashed by the pre-save hook
          existing.status = 'active';
          await existing.save();
          console.log('Admin password rotated');
        }
      } else {
        if (existing.status !== 'active') {
          existing.status = 'active';
          await existing.save();
          console.log('Admin account reactivated');
        }
        console.log('Admin account already exists and is ready');
      }
      console.log(`  Email: ${existing.email}`);
      console.log(`  Role: ${existing.role}`);
    }

    await mongoose.connection.close();
    console.log('Database connection closed');
  } catch (error) {
    console.error(`Error provisioning admin: ${error.message}`);
    process.exitCode = 1;
  }
}

provisionAdmin();
