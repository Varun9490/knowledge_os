const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://neondb_owner:npg_Lk47PFeTjovh@ep-muddy-hall-adg14qlu-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
});

async function main() {
  await client.connect();
  console.log("Connected to DB");

  const docCount = await client.query("SELECT COUNT(*) FROM documents");
  console.log("Documents count:", docCount.rows[0].count);

  const docs = await client.query("SELECT id, title, status, word_count, created_at FROM documents ORDER BY created_at DESC LIMIT 10");
  console.log("Last 10 documents:");
  console.table(docs.rows);

  const chunkCount = await client.query("SELECT COUNT(*) FROM chunks");
  console.log("Chunks count:", chunkCount.rows[0].count);

  const embeddingCount = await client.query("SELECT COUNT(*) FROM embeddings");
  console.log("Embeddings count:", embeddingCount.rows[0].count);

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
