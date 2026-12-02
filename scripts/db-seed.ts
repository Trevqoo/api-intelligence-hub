import { getPool } from '../src/db/client';
import { applySchema } from '../src/db/ddl';

async function main() {
  const pool = getPool();
  await applySchema(pool);
  console.log('[db-seed] Schema verified. Note: Public Interactive Demo runs in an isolated sandbox without polluting real tenant tables.');
  await pool.end();
}

main().catch((err) => {
  console.error('[db-seed] Failed:', err);
  process.exit(1);
});
