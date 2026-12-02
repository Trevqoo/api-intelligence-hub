import { getPool } from '../src/db/client';
import { applySchema } from '../src/db/ddl';

async function main() {
  const pool = getPool();
  await applySchema(pool);
  const res = await pool.query(
    "SELECT count(*)::int AS table_count FROM information_schema.tables WHERE table_schema = 'public'"
  );
  console.log(`[db-migrate] Schema applied successfully. Public tables: ${res.rows[0].table_count}`);
  await pool.end();
}

main().catch((err) => {
  console.error('[db-migrate] Migration failed:', err);
  process.exit(1);
});
