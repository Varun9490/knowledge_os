// ============================================
// Database Migration Runner — knowledge-os-varun
// Runs SQL migration files against Neon Postgres
// ============================================

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const DATABASE_URL = process.env.DATABASE_URL_VARUN;

if (!DATABASE_URL) {
  console.error('DATABASE_URL_VARUN not set in .env');
  process.exit(1);
}

async function runMigrations() {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log('🔗 Connecting to Neon PostgreSQL...');
    const client = await pool.connect();
    console.log('✅ Connected!\n');

    // Read and execute migration files
    const sqlDir = path.resolve(__dirname, '../infra/sql');
    const files = fs.readdirSync(sqlDir).filter(f => f.endsWith('.sql')).sort();

    for (const file of files) {
      console.log(`📄 Running migration: ${file}`);
      const sql = fs.readFileSync(path.join(sqlDir, file), 'utf-8');

      try {
        await client.query(sql);
        console.log(`   ✅ ${file} completed\n`);
      } catch (err) {
        // Some statements may fail if extensions aren't available (e.g., pgvector on free tier)
        // Log but continue
        console.warn(`   ⚠️ ${file} had errors (some may be expected on Neon free tier):`);
        console.warn(`      ${err.message}\n`);

        // Try running statements individually to get past extension issues
        const statements = sql.split(';').filter(s => s.trim().length > 0);
        for (const stmt of statements) {
          try {
            await client.query(stmt);
          } catch (stmtErr) {
            // Skip individual failing statements (e.g., CREATE EXTENSION vector)
            const msg = stmtErr.message;
            if (!msg.includes('already exists') && !msg.includes('extension')) {
              console.warn(`      Skipping: ${msg.slice(0, 80)}`);
            }
          }
        }
      }
    }

    // Verify tables were created
    const result = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    console.log('📊 Tables created:');
    result.rows.forEach(row => console.log(`   - ${row.table_name}`));
    console.log(`\n✅ Migration complete! ${result.rows.length} tables in database.`);

    client.release();
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    await pool.end();
  }
}

runMigrations();
