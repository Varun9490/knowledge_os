const { Client } = require('pg');

const client = new Client('postgresql://neondb_owner:npg_Lk47PFeTjovh@ep-muddy-hall-adg14qlu-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require');

async function seed() {
  await client.connect();
  
  const workspaceId = '00000000-0000-0000-0000-000000000000';
  const sourceId = '11111111-1111-1111-1111-111111111111';

  await client.query(
    "INSERT INTO sources (id, workspace_id, type, name, trust_level) VALUES ($1, $2, 'url', 'Company Wiki', 5) ON CONFLICT DO NOTHING",
    [sourceId, workspaceId]
  );
  console.log("✅ Created Source");

  const docTitle = "Company Remote Work Policy 2026";
  const docContent = "Company Remote Work Policy\nEffective: January 2026\nEmployees are allowed to work remotely for up to 3 days a week. The core working hours are 10:00 AM to 3:00 PM in your local timezone. All team members must be available on Slack during core hours.\nThe company provides a $1000 stipend for home office equipment.";

  const docRes = await client.query(
    "INSERT INTO documents (workspace_id, source_id, source_type, title, content_type, url, scope, trust_level, status, checksum, word_count) VALUES ($1, $2, 'url', $3, 'text/markdown', 'https://wiki.company.com/policy', 'org', 5, 'indexed', 'mock-checksum', 100) RETURNING id",
    [workspaceId, sourceId, docTitle]
  );
  
  const documentId = docRes.rows[0].id;
  console.log(`✅ Created Document: ${documentId}`);

  await client.query(
    "INSERT INTO chunks (document_id, content, chunk_index, start_offset, end_offset, token_count) VALUES ($1, $2, 0, 0, 1000, 150)",
    [documentId, docContent]
  );
  
  console.log("✅ Inserted chunks!");
  await client.end();
}

seed().catch(console.error);
