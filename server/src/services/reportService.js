import Groq from 'groq-sdk';
import { GROQ_API_KEY } from '../config/env.js';

const groq = new Groq({ apiKey: GROQ_API_KEY });

const MIN_TURNS_FOR_FULL_REPORT = 2;

/**
 * transcriptHistory: array of { role: 'user' | 'assistant', content: string }
 * Synthesizes the raw conversation into a structured report a clinician could
 * glance at. Handles short/empty calls gracefully instead of crashing.
 */
export async function generateHealthReport(transcriptHistory) {
  const userTurns = transcriptHistory.filter((t) => t.role === 'user');

  if (!transcriptHistory.length || userTurns.length === 0) {
    return {
      status: 'INCOMPLETE',
      patientName: 'Not provided',
      chiefComplaint: 'Not provided',
      duration: 'Not provided',
      severity: 'Not provided',
      associatedSymptoms: [],
      summary: 'The call ended before any intake information could be collected.',
      flaggedFollowUp: 'None — call ended immediately.',
    };
  }

  const prompt = `Analyze the following healthcare intake call transcript and extract structured information for a clinician to review. If a field genuinely was not discussed, use "Not provided" (or an empty array for lists) rather than guessing.

Transcript (JSON):
${JSON.stringify(transcriptHistory, null, 2)}

Return ONLY a JSON object matching this exact structure, with no extra commentary:
{
  "patientName": "Extracted name or 'Not provided'",
  "chiefComplaint": "Primary symptom or reason for the call, or 'Not provided'",
  "duration": "How long the symptom has been going on, or 'Not provided'",
  "severity": "Severity rating or description, or 'Not provided'",
  "associatedSymptoms": ["array of other symptoms mentioned, empty array if none"],
  "summary": "A neutral 2-3 sentence clinical-style overview of what was discussed",
  "flaggedFollowUp": "Anything urgent or worth a clinician's attention, or 'None flagged'"
}`;

  try {
    const response = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      response_format: { type: 'json_object' },
    });

    const parsed = JSON.parse(response.choices[0].message.content);
    const status = userTurns.length < MIN_TURNS_FOR_FULL_REPORT ? 'PARTIAL' : 'COMPLETE';

    return { status, ...parsed };
  } catch (err) {
    console.error('[reportService] generateHealthReport failed:', err.message);
    // Fail gracefully rather than crashing the call — return what we can.
    return {
      status: 'PARTIAL',
      patientName: 'Not provided',
      chiefComplaint: 'Not provided',
      duration: 'Not provided',
      severity: 'Not provided',
      associatedSymptoms: [],
      summary: 'The report could not be automatically generated due to a processing error. Please review the raw transcript.',
      flaggedFollowUp: 'Report generation failed — manual review recommended.',
    };
  }
}
