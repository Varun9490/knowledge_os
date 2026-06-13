const { Client } = require('pg');
const { GoogleGenAI } = require('@google/genai');
const dotenv = require('dotenv');
const path = require('path');

// Load .env from workspace root
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const dbUrl = process.env.DATABASE_URL_VARUN;
const apiKey = process.env.GEMINI_API_KEY_VARUN;
const model = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';

if (!dbUrl) {
  console.error("Missing DATABASE_URL_VARUN in environment");
  process.exit(1);
}

if (!apiKey) {
  console.error("Missing GEMINI_API_KEY_VARUN in environment");
  process.exit(1);
}

async function main() {
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  console.log("Connected to PostgreSQL database");

  // Find chunks that do not have embeddings
  console.log("Checking for chunks without embeddings...");
  const queryResult = await client.query(`
    SELECT c.id, c.content, d.title
    FROM chunks c
    JOIN documents d ON d.id = c.document_id
    WHERE c.id NOT IN (SELECT chunk_id FROM embeddings)
  `);

  const chunksToEmbed = queryResult.rows;
  console.log(`Found ${chunksToEmbed.length} chunks missing embeddings.`);

  if (chunksToEmbed.length === 0) {
    console.log("All chunks already have embeddings. Nothing to do!");
    await client.end();
    return;
  }

  const ai = new GoogleGenAI({ apiKey });
  let count = 0;

  for (const chunk of chunksToEmbed) {
    try {
      console.log(`Generating embedding for chunk ${chunk.id} in doc: "${chunk.title}"`);
      const response = await ai.models.embedContent({
        model: model,
        contents: chunk.content,
        config: {
          outputDimensionality: 768
        }
      });

      let vector;
      if (response.embedding && response.embedding.values) {
        vector = response.embedding.values;
      } else if (response.embeddings && response.embeddings.length > 0 && response.embeddings[0].values) {
        vector = response.embeddings[0].values;
      }

      if (vector) {
        const vectorStr = `[${vector.join(',')}]`;
        await client.query('INSERT INTO embeddings (chunk_id, vector) VALUES ($1, $2::vector)', [chunk.id, vectorStr]);
        count++;
        console.log(`Successfully indexed chunk ${chunk.id}`);
      } else {
        console.warn(`No embedding values returned for chunk ${chunk.id}`);
      }
    } catch (err) {
      console.error(`Failed to embed chunk ${chunk.id}:`, err.message);
    }
  }

  console.log(`Re-indexing completed. Generated and saved ${count} embeddings.`);
  await client.end();
}

main().catch(err => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
