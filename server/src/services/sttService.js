import fs from 'fs';
import os from 'os';
import path from 'path';
import Groq from 'groq-sdk';
import { GROQ_API_KEY } from '../config/env.js';

const groq = new Groq({ apiKey: GROQ_API_KEY });

/**
 * Transcribe a single audio turn (a Buffer of the full utterance) using
 * Groq's hosted Whisper endpoint. Groq's SDK needs a file-like stream, so
 * we briefly write the buffer to a temp file and clean it up afterward.
 */
export async function transcribeAudio(audioBuffer) {
  if (!audioBuffer || audioBuffer.length === 0) {
    return '';
  }

  const tmpPath = path.join(os.tmpdir(), `turn-${Date.now()}-${Math.random().toString(16).slice(2)}.webm`);
  fs.writeFileSync(tmpPath, audioBuffer);

  try {
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(tmpPath),
      model: 'whisper-large-v3-turbo',
      language: 'en',
      response_format: 'json',
      temperature: 0,
    });
    return (transcription.text || '').trim();
  } finally {
    fs.unlink(tmpPath, () => {});
  }
}
