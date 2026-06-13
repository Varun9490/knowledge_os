import { query, queryOne } from './packages/db/src/client.js';

async function seed() {
  console.log("🌱 Seeding Knowledge OS Database...");

  const workspaceId = '00000000-0000-0000-0000-000000000000';
  const sourceId = '11111111-1111-1111-1111-111111111111';
  
  // 1. Ensure source exists
  await query(
    `INSERT INTO sources (id, workspace_id, type, name, trust_level) 
     VALUES ($1, $2, 'url', 'Company Wiki', 5) 
     ON CONFLICT DO NOTHING`,
    [sourceId, workspaceId]
  );
  
  console.log("✅ Created Source");

  // 2. Define Sample Document
  const docTitle = "Company Remote Work Policy 2026";
  const docContent = `
# Company Remote Work Policy
Effective: January 2026

## General Policy
Employees are allowed to work remotely for up to 3 days a week. The core working hours are 10:00 AM to 3:00 PM in your local timezone. 
All team members must be available on Slack during core hours.

## Equipment
The company provides a $1000 stipend for home office equipment. This can be used for desks, monitors, and ergonomic chairs.

## Travel
If you are required to travel to the HQ for quarterly planning, the company will cover flights, accommodation, and a $75 per diem for meals.
Please submit all receipts through the Expensify app within 14 days.
  `;

  // 3. Insert Document
  const doc = await queryOne(
    `INSERT INTO documents (workspace_id, source_id, source_type, title, content_type, url, scope, trust_level, status, checksum, word_count)
     VALUES ($1, $2, 'url', $3, 'text/markdown', 'https://wiki.company.com/policy', 'org', 5, 'indexed', 'mock-checksum', 100)
     RETURNING id`,
    [workspaceId, sourceId, docTitle]
  );
  
  const documentId = doc?.id;
  console.log(`✅ Created Document: ${documentId}`);

  // 4. Insert Chunk (No embedding since we use keyword search for now)
  await query(
    `INSERT INTO chunks (document_id, content, chunk_index, start_offset, end_offset, token_count)
     VALUES ($1, $2, 0, 0, 1000, 150)`,
    [documentId, docContent]
  );

  console.log("✅ Inserted chunks!");
  console.log("🎉 Seeding complete. You can now ask questions in Slack like 'What is the remote work policy?'");
  process.exit(0);
}

seed().catch(err => {
  console.error("Failed to seed:", err);
  process.exit(1);
});
