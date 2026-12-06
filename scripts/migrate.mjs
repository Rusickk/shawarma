import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL или DATABASE_URL_UNPOOLED не заданы в .env');
  process.exit(1);
}

const runSeed = process.argv.includes('--seed');
const pool = new Pool({ connectionString });
const client = await pool.connect();

try {
  await client.query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `);

  const appliedRes = await client.query('select name from schema_migrations');
  const applied = new Set(appliedRes.rows.map((r) => r.name));

  const migrationsDir = path.resolve('db/migrations');
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`Пропущена (уже применена): ${file}`);
      continue;
    }
    const sqlText = await readFile(path.join(migrationsDir, file), 'utf8');
    await client.query('begin');
    try {
      await client.query(sqlText);
      await client.query('insert into schema_migrations (name) values ($1)', [file]);
      await client.query('commit');
      console.log(`Применена миграция: ${file}`);
    } catch (err) {
      await client.query('rollback');
      throw err;
    }
  }

  if (runSeed) {
    const seedSql = await readFile(path.resolve('db/seed.sql'), 'utf8');
    await client.query('begin');
    try {
      await client.query(seedSql);
      await client.query('commit');
      console.log('Тестовые данные (db/seed.sql) применены');
    } catch (err) {
      await client.query('rollback');
      throw err;
    }
  }
} finally {
  client.release();
  await pool.end();
}
