import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function seed(): Promise<void> {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgres://postgres:mysecret@localhost:5432/headless-ecom-core',
  });

  const seedsDir = path.join(__dirname, '..', 'seeds');
  const files = fs
    .readdirSync(seedsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log(`Found ${files.length} seed files`);

  for (const file of files) {
    const filePath = path.join(seedsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    try {
      await pool.query(sql);
      console.log(`  [OK] ${file}`);
    } catch (err: any) {
      console.error(`  [FAIL] ${file}: ${err.message}`);
    }
  }

  await pool.end();
  console.log('Seeding complete');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
