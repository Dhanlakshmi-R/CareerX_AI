/**
 * One-off helper: copy every collection from the old local MongoDB database
 * into the configured MongoDB Atlas database.
 *
 * Use this after switching MONGO_URI from the local server to Atlas so that
 * previously registered users (and their hashed passwords) keep working.
 *
 * Usage (from the backend folder):
 *   node scripts/migrateLocalToAtlas.js --dry-run
 *   node scripts/migrateLocalToAtlas.js
 *
 * Optional environment variables:
 *   LOCAL_MONGO_URI   default: mongodb://127.0.0.1:27017/careerx_ai
 *   MONGO_DNS_SERVERS optional DNS fallback, e.g. 8.8.8.8,1.1.1.1
 *
 * The script is idempotent: documents are upserted by _id, so it can be run
 * more than once without creating duplicates. Password hashes are copied
 * as-is, so existing credentials continue to work.
 */
import dns from 'node:dns';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

dotenv.config();

const dnsServers = String(process.env.MONGO_DNS_SERVERS || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
if (dnsServers.length) dns.setServers(dnsServers);

const LOCAL_URI = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai';
const TARGET_URI = process.env.MONGO_URI;
const DRY_RUN = process.argv.includes('--dry-run');

const databaseName = (uri) => {
  try {
    const parsed = new URL(uri.replace(/^mongodb\+srv:\/\//, 'mongodb://'));
    return decodeURIComponent(parsed.pathname.replace(/^\//, '')) || 'test';
  } catch {
    return 'test';
  }
};

if (!TARGET_URI) {
  console.error('MONGO_URI is not configured in backend/.env');
  process.exit(1);
}

const run = async () => {
  const localClient = new MongoClient(LOCAL_URI, { serverSelectionTimeoutMS: 8000 });
  const targetClient = new MongoClient(TARGET_URI, { serverSelectionTimeoutMS: 15000 });
  let exitCode = 0;

  try {
    await localClient.connect();
    console.log('Connected to local MongoDB');
    await targetClient.connect();
    console.log('Connected to target MongoDB (Atlas)');

    const source = localClient.db(databaseName(LOCAL_URI));
    const target = targetClient.db(databaseName(TARGET_URI));

    const collections = (await source.listCollections().toArray())
      .map((entry) => entry.name)
      .filter((name) => !name.startsWith('system.'));

    console.log(`\n${DRY_RUN ? 'DRY RUN — no writes' : 'Migrating'} ${collections.length} collections\n`);

    for (const name of collections) {
      const documents = await source.collection(name).find().toArray();
      let copied = 0;
      let skipped = 0;

      if (!DRY_RUN) {
        for (const document of documents) {
          try {
            // Older local records predate the status field; without this the
            // admin portal would count them as inactive even though they can
            // still log in.
            if (name === 'users' && !document.status) document.status = 'active';
            if (name === 'users' && document.tokenVersion === undefined) document.tokenVersion = 0;
            await target
              .collection(name)
              .replaceOne({ _id: document._id }, document, { upsert: true });
            copied += 1;
          } catch (error) {
            skipped += 1;
            if (skipped <= 3) {
              const hint = document.email ? ` (${document.email})` : '';
              console.warn(`  skipped ${name}/${document._id}${hint}: ${error.message}`);
            }
          }
        }
      }

      console.log(
        `${name.padEnd(26)} ${String(documents.length).padStart(4)} source` +
          (DRY_RUN ? '' : ` · ${copied} copied · ${skipped} skipped`)
      );
    }

    if (!DRY_RUN) {
      const users = target.collection('users');
      console.log('\nTarget database accounts:');
      console.log(`  users:  ${await users.countDocuments()}`);
      console.log(`  admins: ${await users.countDocuments({ role: 'admin' })}`);
      console.log(`  active: ${await users.countDocuments({
        $or: [{ status: 'active' }, { status: { $exists: false } }],
      })}`);
    }
  } catch (error) {
    exitCode = 1;
    console.error(`Migration failed: ${error.message}`);
  } finally {
    await localClient.close().catch(() => {});
    await targetClient.close().catch(() => {});
  }

  process.exit(exitCode);
};

run();
