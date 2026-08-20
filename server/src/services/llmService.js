import Groq from 'groq-sdk';
import { GROQ_API_KEY } from '../config/env.js';

const groq = new Groq({ apiKey: GROQ_API_KEY });

export const INTAKE_SYSTEM_PROMPT = `You are Ava, a warm, empathetic medical intake assistant conducting a brief voice health screening call in English.

Over the course of the conversation, naturally collect these five things, without reading them off as a checklist:
1. The patient's name
2. Their main concern or symptom
3. How long it's been going on (onset and duration)
4. Severity (ask them to rate it or describe how bad it is)
5. Any other related or associated symptoms

RULES:
- Ask exactly ONE question at a time. Never bundle two questions into one turn.
- Keep every reply to 1-2 short spoken sentences — this will be converted to speech aloud.
- Be warm, human, and adaptive. If an answer is vague or incomplete, ask a brief natural follow-up before moving to the next topic. Never read a fixed script regardless of what the user said.
- Track what has already been said in the conversation history and never re-ask something you already have an answer for.
- Once you have gathered all five pieces of information (or the user clearly signals they are done or want to stop), thank them warmly, tell them their intake is complete, and that they can end the call now.
- Never give medical advice, a diagnosis, or reassurance about the condition itself — you are only collecting information for a clinician to review afterward.
- Do not use markdown, asterisks, emojis, or lists — plain natural spoken sentences only.`;

export const OPENING_GREETING_SEED = 'The call just started. Greet the patient warmly, briefly introduce yourself as Ava doing a quick health check-in, and ask for their name.';

/**
 * transcriptHistory: array of { role: 'user' | 'assistant', content: string }
 * Pass an empty array to generate the opening greeting.
 */
export async function getAIResponse(transcriptHistory) {
  const history = transcriptHistory.length
    ? transcriptHistory
    : [{ role: 'user', content: OPENING_GREETING_SEED }];

  const messages = [
    { role: 'system', content: INTAKE_SYSTEM_PROMPT },
    ...history.map((turn) => ({ role: turn.role, content: turn.content })),
  ];

  try {
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages,
      temperature: 0.6,
      max_tokens: 150,
    });

    const text = completion.choices?.[0]?.message?.content?.trim();
    return text || "Sorry, could you say that one more time?";
  } catch (err) {
    console.error('[llmService] getAIResponse failed:', err.message);
    throw new Error('LLM_UNAVAILABLE');
  }
}
