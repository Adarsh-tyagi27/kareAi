/**
 * RAG Retriever — Semantic Vector Search
 *
 * Primary:  Gemini text-embedding-004 embeddings + cosine similarity
 *           Requires embeddings.json (run: node server/buildEmbeddings.js)
 *
 * Fallback: Keyword matching (always works, no API needed)
 */

const fs = require('fs');
const path = require('path');

const knowledgeBase = require('./medicalKnowledge.json');

const EMBEDDINGS_PATH = path.resolve(__dirname, 'embeddings.json');

// ── Utility ─────────────────────────────────────────────────────────────────

const normalize = (text) =>
  text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Cosine similarity between two numeric vectors.
 * Returns a value between -1 and 1 (higher = more similar).
 */
const cosineSimilarity = (vecA, vecB) => {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  const len = Math.min(vecA.length, vecB.length);
  for (let i = 0; i < len; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
};

// ── API Key Resolution ───────────────────────────────────────────────────────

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

// ── Embeddings Cache ─────────────────────────────────────────────────────────

let cachedEmbeddings = null;

const loadEmbeddings = () => {
  if (cachedEmbeddings !== null) return cachedEmbeddings;
  if (!fs.existsSync(EMBEDDINGS_PATH)) {
    console.log('[RAG] embeddings.json not found — using keyword fallback. Run: node server/buildEmbeddings.js');
    cachedEmbeddings = null;
    return null;
  }
  try {
    const raw = fs.readFileSync(EMBEDDINGS_PATH, 'utf8');
    cachedEmbeddings = JSON.parse(raw);
    console.log(`[RAG] Loaded ${cachedEmbeddings.length} pre-computed embeddings (${cachedEmbeddings[0]?.dimension || '?'}d vectors)`);
    return cachedEmbeddings;
  } catch (err) {
    console.error('[RAG] Failed to parse embeddings.json:', err.message);
    cachedEmbeddings = null;
    return null;
  }
};

// Pre-load on import
loadEmbeddings();

// ── Query Embedding ──────────────────────────────────────────────────────────

/**
 * Embed the query text using Gemini text-embedding-004.
 * Returns a float32 vector.
 */
const embedQuery = async (text, apiKey) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: { parts: [{ text }] }
    })
  });

  if (!res.ok) {
    throw new Error(`Embedding API returned ${res.status}`);
  }

  const data = await res.json();
  return data.embedding.values;
};

// ── Keyword Fallback ─────────────────────────────────────────────────────────

const scoreEntry = (entry, normalizedSymptoms) => {
  let score = 0;
  for (const keyword of entry.keywords) {
    if (normalizedSymptoms.includes(keyword.toLowerCase())) {
      score += 1;
    }
  }
  return score;
};

const keywordRetrieve = (symptoms, topN) => {
  const normalized = normalize(symptoms);
  return knowledgeBase
    .map(e => ({ entry: e, score: scoreEntry(e, normalized) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map(({ entry }) => entry);
};

// ── Main Retrieval Function ──────────────────────────────────────────────────

/**
 * Retrieve the top N most semantically relevant knowledge entries
 * for a given symptom description.
 *
 * Uses vector similarity if embeddings.json exists, otherwise falls
 * back to keyword matching.
 *
 * @param {string} symptoms - Patient symptom text
 * @param {number} topN - Number of results to return (default: 3)
 * @returns {Promise<Array>} Array of knowledge base entries
 */
const retrieveContext = async (symptoms, topN = 3) => {
  const embeddings = loadEmbeddings();
  const apiKey = getApiKey();

  // ── Path A: Semantic Vector Search ──────────────────────────────────────
  if (embeddings && embeddings.length > 0 && apiKey) {
    try {
      const queryVector = await embedQuery(symptoms, apiKey);

      const scored = embeddings.map(e => ({
        condition: e.condition,
        similarity: cosineSimilarity(queryVector, e.vector),
      }));

      scored.sort((a, b) => b.similarity - a.similarity);
      const top = scored.slice(0, topN);

      const results = top
        .map(({ condition, similarity }) => {
          const entry = knowledgeBase.find(e => e.condition === condition);
          if (entry) {
            console.log(`[RAG] ✓ ${condition} (similarity: ${similarity.toFixed(4)})`);
          }
          return entry;
        })
        .filter(Boolean);

      if (results.length > 0) {
        return results;
      }
    } catch (err) {
      console.warn(`[RAG] Vector search failed (${err.message}), falling back to keyword search`);
    }
  }

  // ── Path B: Keyword Fallback ─────────────────────────────────────────────
  const results = keywordRetrieve(symptoms, topN);
  if (results.length > 0) {
    console.log(`[RAG] Keyword search: ${results.map(r => r.condition).join(', ')}`);
  } else {
    console.log('[RAG] No matches found in knowledge base');
  }
  return results;
};

// ── Context String Builder ───────────────────────────────────────────────────

/**
 * Build the guideline context string to inject into the Gemini prompt.
 */
const buildContextString = (retrievedEntries) => {
  if (!retrievedEntries || retrievedEntries.length === 0) {
    return '';
  }

  const parts = retrievedEntries.map(e =>
    `Condition: ${e.condition}
Guidelines: ${e.guidelines}
Safety Rules: ${e.safetyRules}
Additional Red Flags to watch for: ${e.redFlags.join('; ')}`
  );

  return `--- RETRIEVED MEDICAL GUIDELINES (RAG) ---
The following verified medical guidelines are relevant to this patient's symptoms.
Your response MUST be consistent with and grounded in these guidelines:

${parts.join('\n\n')}
--- END OF RETRIEVED GUIDELINES ---`;
};

module.exports = { retrieveContext, buildContextString };
