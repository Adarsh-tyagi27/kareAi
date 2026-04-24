/**
 * buildEmbeddings.js
 *
 * One-time script to pre-compute semantic embeddings for all
 * entries in medicalKnowledge.json using the Gemini text-embedding-004 model.
 *
 * Run with: node server/buildEmbeddings.js
 *
 * Output: server/embeddings.json (committed to repo, not rebuilt every time)
 */

const fs = require('fs');
const path = require('path');

const knowledge = require('./medicalKnowledge.json');

// ── API Key Resolution ──────────────────────────────────────────────────────
const getApiKey = () => {
  let apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    try {
      const envPath = path.resolve(__dirname, '../.env');
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        const match = content.match(/VITE_GEMINI_API_KEY=(.*)/);
        if (match) apiKey = match[1].trim();
      }
    } catch (_) {}
  }
  return apiKey;
};

const EMBED_MODEL = 'models/gemini-embedding-2';
const EMBED_URL = (key) =>
  `https://generativelanguage.googleapis.com/v1beta/${EMBED_MODEL}:embedContent?key=${key}`;

const embedText = async (text, apiKey) => {
  const res = await fetch(EMBED_URL(apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: { parts: [{ text }] }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Embedding API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.embedding.values;
};

// ── Entry → Text Representation ────────────────────────────────────────────
// Rich text representation gives better semantic coverage
const buildEntryText = (entry) => {
  return [
    `Medical Condition: ${entry.condition}`,
    `Common symptoms and keywords: ${entry.keywords.join(', ')}`,
    `Clinical guidelines: ${entry.guidelines}`,
    `Safety considerations: ${entry.safetyRules}`,
    `Red flags to watch for: ${entry.redFlags.join('; ')}`
  ].join('\n');
};

// ── Main ────────────────────────────────────────────────────────────────────
const main = async () => {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.error('❌ No Gemini API key found. Set VITE_GEMINI_API_KEY in your .env file.');
    process.exit(1);
  }

  console.log(`🔬 Building semantic embeddings for ${knowledge.length} medical knowledge entries...`);
  console.log(`   Using: Gemini text-embedding-004\n`);

  const embeddings = [];
  let failed = 0;

  for (let i = 0; i < knowledge.length; i++) {
    const entry = knowledge[i];
    const prefix = `   [${String(i + 1).padStart(2, '0')}/${knowledge.length}] ${entry.condition}`;
    process.stdout.write(`${prefix}...`);

    try {
      const text = buildEntryText(entry);
      const vector = await embedText(text, apiKey);
      embeddings.push({
        condition: entry.condition,
        text,
        vector,
        dimension: vector.length
      });
      process.stdout.write(` ✓ (${vector.length}d)\n`);
    } catch (err) {
      process.stdout.write(` ✗ ${err.message}\n`);
      failed++;
    }

    // 300ms delay to respect rate limits (Gemini free tier: 1500 req/min)
    if (i < knowledge.length - 1) {
      await new Promise(r => setTimeout(r, 300));
    }
  }

  const outPath = path.resolve(__dirname, 'embeddings.json');
  fs.writeFileSync(outPath, JSON.stringify(embeddings, null, 2));

  console.log(`\n✅ Done! Saved ${embeddings.length} embeddings to server/embeddings.json`);
  if (failed > 0) {
    console.warn(`⚠️  ${failed} entries failed — re-run the script to retry.`);
  }
  console.log(`\n💡 The RAG system will now automatically use semantic vector search.`);
};

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
