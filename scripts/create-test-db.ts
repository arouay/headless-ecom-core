import { Client } from 'pg';

const DB_NAME = 'headless-ecom-core-test';

async function createTestDatabase() {
  const client = new Client({
    connectionString: 'postgres://postgres:mysecret@localhost:5432/postgres',
  });

  try {
    await client.connect();

    const result = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [DB_NAME],
    );

    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`Database "${DB_NAME}" created.`);
    } else {
      console.log(`Database "${DB_NAME}" already exists.`);
    }
  } finally {
    await client.end();
  }
}

createTestDatabase().catch((err) => {
  console.error('Failed to create test database:', err.message);
  process.exit(1);
});
