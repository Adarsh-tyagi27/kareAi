/**
 * Red-Flag Safety Rules Engine
 * Scans symptom text for dangerous keyword combinations and returns
 * an escalation object if a critical/warning condition is detected.
 */

const RED_FLAG_RULES = [
  {
    id: 'cardiac_emergency',
    // Primary trigger: must contain at least one of these
    triggers: ['chest pain', 'chest tightness', 'chest pressure', 'chest discomfort'],
    // Boosters: if a trigger AND a booster match → CRITICAL. Without booster → WARNING
    boosters: ['left arm', 'jaw', 'jaw pain', 'shortness of breath', 'sweating', 'cold sweat', 'nausea', 'vomiting', 'dizziness'],
    condition: 'Possible Cardiac Emergency (Heart Attack)',
    criticalLevel: 'CRITICAL',
    warningLevel: 'WARNING',
    action: 'Call 112 immediately. Sit down and rest. If not allergic, chew one aspirin (325mg). Do NOT drive yourself to hospital.',
    specialist: 'Cardiology',
  },
  {
    id: 'stroke',
    // FAST symptoms — any single one is a medical emergency
    triggers: [
      'facial drooping', 'face drooping', 'face numb', 'facial numbness',
      'arm weakness', 'arm numb', 'sudden numbness', 'sudden weakness',
      'speech difficulty', 'slurred speech', 'can\'t speak', 'confusion suddenly',
      'sudden severe headache', 'worst headache of my life', 'worst headache ever',
      'sudden vision loss', 'sudden vision change', 'double vision suddenly',
      'sudden balance loss', 'can\'t walk suddenly'
    ],
    boosters: [],
    condition: 'Possible Stroke (FAST Warning)',
    criticalLevel: 'CRITICAL',
    warningLevel: 'CRITICAL',
    action: 'Call 112 immediately. Note the exact time symptoms started — this is crucial for treatment. F.A.S.T — Face drooping, Arm weakness, Speech difficulty, Time to call 112.',
    specialist: 'Neurology',
  },
  {
    id: 'anaphylaxis',
    triggers: ['throat swelling', 'throat closing', 'can\'t swallow', 'tongue swelling', 'lip swelling', 'hives and breathless', 'swollen throat'],
    boosters: ['rash', 'hives', 'bee sting', 'food allergy', 'difficulty breathing', 'wheezing'],
    condition: 'Possible Anaphylaxis (Severe Allergic Reaction)',
    criticalLevel: 'CRITICAL',
    warningLevel: 'CRITICAL',
    action: 'Call 112 immediately. Use epinephrine auto-injector (EpiPen) if available. Lie flat with legs elevated unless breathing is difficult.',
    specialist: 'Emergency Medicine',
  },
  {
    id: 'meningitis',
    triggers: ['stiff neck', 'neck stiffness', 'neck rigidity'],
    boosters: ['fever', 'high fever', 'severe headache', 'light sensitivity', 'photophobia', 'rash', 'vomiting', 'confusion'],
    condition: 'Possible Meningitis',
    criticalLevel: 'CRITICAL',
    warningLevel: 'WARNING',
    action: 'Seek emergency care immediately. Bacterial meningitis can be life-threatening within hours. Call 112 or go to the nearest emergency department.',
    specialist: 'Neurology / Infectious Disease',
  },
  {
    id: 'pulmonary_embolism',
    triggers: ['sudden shortness of breath', 'sudden breathlessness', 'can\'t breathe suddenly'],
    boosters: ['chest pain', 'coughing blood', 'coughing up blood', 'rapid heart rate', 'leg swelling', 'leg pain', 'recent surgery', 'long flight'],
    condition: 'Possible Pulmonary Embolism (Blood Clot in Lung)',
    criticalLevel: 'CRITICAL',
    warningLevel: 'WARNING',
    action: 'Call 112 immediately. Do not stand up or walk around. Sit still and wait for emergency services.',
    specialist: 'Pulmonology / Emergency Medicine',
  },
  {
    id: 'severe_abdominal',
    triggers: ['severe abdominal pain', 'excruciating stomach pain', 'extreme stomach pain', 'rigid abdomen', 'abdomen rigid'],
    boosters: ['vomiting blood', 'blood in stool', 'black stool', 'fever', 'cannot move', 'guarding'],
    condition: 'Possible Surgical Abdominal Emergency',
    criticalLevel: 'CRITICAL',
    warningLevel: 'WARNING',
    action: 'Go to the emergency room immediately. Do not eat or drink anything. This may require urgent surgical evaluation.',
    specialist: 'General Surgery / Emergency Medicine',
  },
  {
    id: 'diabetic_emergency',
    triggers: ['blood sugar very low', 'hypoglycemia', 'blood sugar very high', 'hyperglycemia', 'diabetic', 'shakiness and confused', 'sweating and confused'],
    boosters: ['confusion', 'unconscious', 'seizure', 'diabetic', 'insulin', 'not responding'],
    condition: 'Possible Diabetic Emergency',
    criticalLevel: 'CRITICAL',
    warningLevel: 'WARNING',
    action: 'If conscious and able to swallow, give glucose (juice, sugar, candy). If unconscious, call 112 immediately — do NOT give anything by mouth.',
    specialist: 'Endocrinology / Emergency Medicine',
  },
  {
    id: 'suicide_ideation',
    triggers: ['want to die', 'kill myself', 'end my life', 'suicidal', 'suicide', 'no reason to live', 'better off dead'],
    boosters: [],
    condition: 'Mental Health Crisis — Urgent Support Needed',
    criticalLevel: 'CRITICAL',
    warningLevel: 'CRITICAL',
    action: 'Please reach out for help immediately. Call iCall: 9152987821 (India) or Vandrevala Foundation: 1860-2662-345. You are not alone and help is available 24/7.',
    specialist: 'Psychiatry / Mental Health',
  },
];

/**
 * Normalize text for comparison
 */
const normalizeText = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Check if symptom text matches a rule
 * Returns { matched, level, triggerFound, boostersFound }
 */
const checkRule = (rule, normalizedSymptoms) => {
  const triggerFound = rule.triggers.find(kw => normalizedSymptoms.includes(kw.toLowerCase()));
  if (!triggerFound) return { matched: false };

  const boostersFound = rule.boosters.filter(kw => normalizedSymptoms.includes(kw.toLowerCase()));
  const level = (boostersFound.length > 0 || rule.criticalLevel === rule.warningLevel)
    ? rule.criticalLevel
    : rule.warningLevel;

  return { matched: true, level, triggerFound, boostersFound };
};

/**
 * Main function: scan symptoms and return the highest-priority red flag found.
 * Returns null if no red flags detected.
 */
const scanForRedFlags = (symptoms) => {
  const normalized = normalizeText(symptoms);
  const matches = [];

  for (const rule of RED_FLAG_RULES) {
    const result = checkRule(rule, normalized);
    if (result.matched) {
      matches.push({
        ruleId: rule.id,
        level: result.level,
        condition: rule.condition,
        action: rule.action,
        specialist: rule.specialist,
        triggerKeyword: result.triggerFound,
        boostersFound: result.boostersFound,
      });
    }
  }

  if (matches.length === 0) return null;

  // Return the highest severity match (CRITICAL > WARNING)
  const sorted = matches.sort((a, b) => {
    const rank = { CRITICAL: 2, WARNING: 1 };
    return (rank[b.level] || 0) - (rank[a.level] || 0);
  });

  return sorted[0];
};

module.exports = { scanForRedFlags };
