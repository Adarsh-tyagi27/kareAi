/**
 * CareAI Agent Orchestration Pipeline
 *
 * Workflow:
 *   1. Red-Flag Safety Check  → immediate escalation if critical
 *   2. RAG Retrieval          → pull relevant medical guidelines
 *   3. Gemini AI Call         → grounded diagnosis with context
 *   4. Output Validation      → ensure required fields exist
 *   5. Follow-Up Generation   → adaptive follow-up based on history
 *
 * Returns an enriched response object with aiResult, escalation,
 * ragContext, and followUp fields.
 */

const { scanForRedFlags } = require('./redFlagRules');
const { retrieveContext, buildContextString } = require('./ragRetriever');
const fs = require('fs');
const path = require('path');

// Load API key from .env file or environment
const getApiKey = () => {
  let apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    try {
      const envPath = path.resolve(__dirname, '../.env');
      if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        const match = envContent.match(/VITE_GEMINI_API_KEY=(.*)/);
        if (match) apiKey = match[1].trim();
      }
    } catch (_) {}
  }
  return apiKey;
};

// Models tried in order — if primary is overloaded (503), fallback to next
const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

const GEMINI_URL = (model, key) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/**
 * Make a Gemini API call with automatic model fallback and retry.
 * Tries each model once; on 503 (overloaded) moves to the next.
 * On other transient errors, retries the same model up to 2 times.
 */
const callGemini = async (prompt, apiKey) => {
  for (const model of GEMINI_MODELS) {
    let lastError;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(GEMINI_URL(model, apiKey), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              thinkingConfig: { thinkingBudget: 0 }
            }
          })
        });

        if (res.status === 503) {
          console.warn(`[Agent] ${model} overloaded — trying next model`);
          lastError = new Error(`${model} returned 503`);
          break; // move to next model, don't retry same
        }

        if (!res.ok) {
          const errText = await res.text();
          console.error(`[Agent] ${model} error ${res.status}:`, errText.slice(0, 200));
          lastError = new Error(`Gemini API returned ${res.status}`);
          if (attempt < 2) await sleep(1000 * attempt);
          continue;
        }

        const data = await res.json();
        let rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        console.log(`[Agent] ✓ ${model} responded`);

        try {
          return JSON.parse(rawText);
        } catch {
          console.error('[Agent] Failed to parse Gemini JSON:', rawText.slice(0, 200));
          throw new Error('AI returned malformed JSON');
        }
      } catch (fetchErr) {
        lastError = fetchErr;
        if (attempt < 2) await sleep(1000 * attempt);
      }
    }
  }
  throw new Error('All Gemini models unavailable. Please try again shortly.');
};

/**
 * Validate and sanitize the Gemini diagnosis result.
 * Fills missing fields with sensible defaults.
 */
const validateDiagnosisResult = (raw) => {
  const result = {
    predicted_disease: raw.predicted_disease || 'Undetermined — please consult a doctor',
    description: raw.description || 'Unable to generate a description at this time.',
    recommended_specialist: raw.recommended_specialist || 'General Medicine',
  };

  // Handle new structured medication format or fallback to old string format
  if (Array.isArray(raw.recommended_medications) && raw.recommended_medications.length > 0) {
    result.recommended_medications = raw.recommended_medications.map((med) => ({
      name: med.name || 'Unknown',
      dosage: med.dosage || 'As directed',
      frequency: med.frequency || 'As directed',
      duration: med.duration || 'As directed',
      notes: med.notes || ''
    }));
    // Keep legacy field for backward compat
    result.recommended_medication = result.recommended_medications.map(m => m.name).join(', ');
  } else if (raw.recommended_medication) {
    // Old format — parse into structured format
    const medNames = String(raw.recommended_medication).split(',').map(m => m.trim()).filter(Boolean);
    result.recommended_medications = medNames.map(name => ({
      name,
      dosage: 'As directed by physician',
      frequency: 'As directed',
      duration: 'As directed',
      notes: ''
    }));
    result.recommended_medication = raw.recommended_medication;
  } else {
    result.recommended_medications = [];
    result.recommended_medication = 'Please consult a physician for medication advice.';
  }

  return result;
};

/**
 * Generate an adaptive follow-up plan based on current diagnosis
 * and the patient's diagnosis history.
 */
const generateFollowUp = async (currentDiagnosis, pastDiagnoses, apiKey) => {
  if (!apiKey) return null;

  const pastSummary = pastDiagnoses.length > 0
    ? pastDiagnoses
        .slice(0, 3)
        .map(r => {
          try {
            const ai = typeof r.aiResult === 'string' ? JSON.parse(r.aiResult) : r.aiResult;
            return `- ${ai?.predicted_disease || 'Unknown'} (${new Date(r.createdAt).toLocaleDateString()})`;
          } catch {
            return `- Unknown (${new Date(r.createdAt).toLocaleDateString()})`;
          }
        })
        .join('\n')
    : 'No previous diagnoses recorded.';

  const prompt = `You are a medical AI assistant. A patient has just been diagnosed with "${currentDiagnosis}".
Their recent diagnosis history is:
${pastSummary}

Based on the current diagnosis and history, generate a concise adaptive follow-up plan.
Respond with pure JSON (no markdown) matching EXACTLY this structure:
{
  "followUpIn": "e.g. 2-3 days or 1 week",
  "monitorSymptoms": ["symptom 1 to watch for", "symptom 2"],
  "lifestyleAdvice": ["advice 1", "advice 2", "advice 3"],
  "warningSign": "One sentence: when to seek emergency care immediately",
  "recurringPattern": "One sentence observation about recurring conditions if any, or null if no pattern"
}`;

  try {
    const result = await callGemini(prompt, apiKey);
    return {
      followUpIn: result.followUpIn || '1 week',
      monitorSymptoms: Array.isArray(result.monitorSymptoms) ? result.monitorSymptoms : [],
      lifestyleAdvice: Array.isArray(result.lifestyleAdvice) ? result.lifestyleAdvice : [],
      warningSign: result.warningSign || 'Seek emergency care if symptoms worsen significantly.',
      recurringPattern: result.recurringPattern || null,
    };
  } catch (err) {
    console.error('[Agent] Follow-up generation failed:', err.message);
    return null;
  }
};

/**
 * Main agent pipeline: runDiagnosis
 *
 * @param {string} symptoms - Patient symptom description
 * @param {string[]} tags - Selected symptom tags
 * @param {Object[]} pastDiagnoses - Recent intake records from DB
 * @returns {Object} { aiResult, escalation, ragSources, followUp }
 */
const runDiagnosis = async (symptoms, tags = [], pastDiagnoses = []) => {
  const apiKey = getApiKey();

  // ── Step 1: Red-Flag Safety Check ──────────────────────────────────────────
  const escalation = scanForRedFlags(symptoms);

  // If CRITICAL, we can shortcut and not wait for AI — return escalation immediately
  // We still call AI in parallel for completeness but frontend prioritizes escalation
  const isCritical = escalation?.level === 'CRITICAL';

  // ── Step 2: RAG Context Retrieval ──────────────────────────────────────────
  // Now uses semantic vector search (Gemini text-embedding-004) with keyword fallback
  const ragEntries = await retrieveContext(symptoms, 3);
  const ragContext = buildContextString(ragEntries);
  const ragSources = ragEntries.map(e => e.condition);

  // ── Step 3: Gemini AI Diagnosis Call ───────────────────────────────────────
  let aiResult = null;

  if (!apiKey) {
    console.warn('[Agent] No API key — using fallback diagnosis');
    aiResult = {
      predicted_disease: isCritical ? escalation.condition : 'Viral Infection (Simulated — No API Key)',
      description: isCritical
        ? `URGENT: ${escalation.action}`
        : 'This is a simulated backend response. Configure VITE_GEMINI_API_KEY for real AI analysis.',
      recommended_medications: [{ name: 'Please consult a physician', dosage: 'N/A', frequency: 'N/A', duration: 'N/A', notes: '' }],
      recommended_medication: 'Please consult a physician.',
      recommended_specialist: isCritical ? escalation.specialist : 'General Medicine',
    };
  } else {
    const tagContext = tags.length > 0 ? `\nPatient-selected symptom tags: ${tags.join(', ')}.` : '';

    const prompt = `You are an expert medical AI assistant providing preliminary clinical guidance.${tagContext}

A patient has described these symptoms: "${symptoms}"

${ragContext}

Based on the symptoms and the retrieved medical guidelines above, provide a diagnosis.
Your response MUST be grounded in the guidelines provided. If the symptoms match a known condition in the guidelines, use those guidelines to inform your response.

Respond with pure JSON (no markdown, no code blocks) matching EXACTLY this structure:
{
  "predicted_disease": "Name of the most likely condition",
  "description": "2-3 sentences: start with an empathetic 1-sentence response, then briefly explain the condition and its typical course",
  "recommended_medications": [
    {
      "name": "Medication name",
      "dosage": "e.g. 500mg",
      "frequency": "e.g. Every 6 hours or Twice daily",
      "duration": "e.g. 3-5 days or As long as prescribed",
      "notes": "e.g. Take with food or Avoid in pregnancy"
    }
  ],
  "recommended_specialist": "Specialty name only, e.g. Cardiology or General Medicine"
}

IMPORTANT RULES:
- Include 1-3 specific medications with full dosage and timing details
- Do NOT use placeholder text like 'as directed' — be specific where guidelines allow
- The recommended_specialist must be a single specialty name (no commas)
- Never diagnose life-threatening emergencies as minor conditions`;

    try {
      const raw = await callGemini(prompt, apiKey);
      aiResult = validateDiagnosisResult(raw);
    } catch (err) {
      console.error('[Agent] Gemini diagnosis failed:', err.message);
      aiResult = {
        predicted_disease: 'Analysis Error',
        description: 'We encountered an error during AI analysis. The symptoms have been recorded. Please consult a doctor directly.',
        recommended_medications: [],
        recommended_medication: 'Please consult a physician.',
        recommended_specialist: 'General Medicine',
      };
    }
  }

  // ── Step 4: Follow-Up Generation ───────────────────────────────────────────
  let followUp = null;
  // Only generate follow-up if not a critical emergency (to keep response fast)
  if (!isCritical && apiKey) {
    followUp = await generateFollowUp(aiResult.predicted_disease, pastDiagnoses, apiKey);
  }

  // ── Step 5: Compose final response ─────────────────────────────────────────
  return {
    aiResult,
    escalation: escalation || null,
    ragSources,
    followUp,
  };
};

module.exports = { runDiagnosis };
