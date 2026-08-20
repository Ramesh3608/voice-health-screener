import { WebSocketServer } from 'ws';
import { transcribeAudio } from '../services/sttService.js';
import { getAIResponse } from '../services/llmService.js';
import { generateHealthReport } from '../services/reportService.js';

// Text-to-speech runs client-side via the browser's SpeechSynthesis API —
// the server only needs to produce text. See client/src/App.jsx.

// Below this many characters of transcribed speech, treat it as silence /
// noise rather than a real answer, and ask the user to repeat instead of
// sending garbage into the LLM.
const MIN_VALID_TRANSCRIPT_LENGTH = 2;

function send(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function handleStartCall(ws, session) {
  session.transcriptHistory = [];
  session.started = true;
  send(ws, { event: 'STATUS', data: 'CONNECTED' });

  try {
    const greeting = await getAIResponse([]);
    session.transcriptHistory.push({ role: 'assistant', content: greeting });
    send(ws, { event: 'AGENT_TEXT', text: greeting });
  } catch (err) {
    console.error('[callHandler] opening greeting failed:', err.message);
    send(ws, {
      event: 'ERROR',
      message: "Couldn't start the call right now. Please try again in a moment.",
    });
  }
}

async function handleUserAudio(ws, session, audioBuffer) {
  if (!session.started) return;
  if (session.isProcessing) return; // ignore overlapping turns during push-to-talk

  session.isProcessing = true;
  try {
    let transcript;
    try {
      transcript = await transcribeAudio(audioBuffer);
    } catch (err) {
      console.error('[callHandler] STT failed:', err.message);
      send(ws, {
        event: 'ERROR',
        message: "I had trouble hearing that. Could you try again?",
      });
      return;
    }

    if (!transcript || transcript.length < MIN_VALID_TRANSCRIPT_LENGTH) {
      // Silence or unclear audio — nudge the user without touching history.
      const nudge = "Sorry, I didn't catch that — could you say it again?";
      send(ws, { event: 'AGENT_TEXT', text: nudge });
      return;
    }

    session.transcriptHistory.push({ role: 'user', content: transcript });
    send(ws, { event: 'TRANSCRIPT_UPDATE', role: 'user', text: transcript });

    let agentReply;
    try {
      agentReply = await getAIResponse(session.transcriptHistory);
    } catch (err) {
      console.error('[callHandler] LLM failed:', err.message);
      send(ws, {
        event: 'ERROR',
        message: "Something went wrong on my end. Let's try that again.",
      });
      // Roll back the user turn we just added so the retry doesn't duplicate it.
      session.transcriptHistory.pop();
      return;
    }

    session.transcriptHistory.push({ role: 'assistant', content: agentReply });
    send(ws, { event: 'TRANSCRIPT_UPDATE', role: 'assistant', text: agentReply });
  } finally {
    session.isProcessing = false;
  }
}

async function handleEndCall(ws, session) {
  try {
    const report = await generateHealthReport(session.transcriptHistory || []);
    send(ws, { event: 'REPORT_GENERATED', report });
  } catch (err) {
    console.error('[callHandler] report generation failed unexpectedly:', err.message);
    send(ws, {
      event: 'ERROR',
      message: 'Could not generate the report, but your call has ended.',
    });
  } finally {
    send(ws, { event: 'CALL_ENDED' });
  }
}

export function setupCallWebSocket(server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    const session = {
      transcriptHistory: [],
      isProcessing: false,
      started: false,
    };

    ws.on('message', async (data, isBinary) => {
      try {
        if (isBinary) {
          await handleUserAudio(ws, session, data);
          return;
        }

        const payload = JSON.parse(data.toString());
        switch (payload.event) {
          case 'START_CALL':
            await handleStartCall(ws, session);
            break;
          case 'END_CALL':
            await handleEndCall(ws, session);
            break;
          default:
            console.warn('[callHandler] Unknown event type:', payload.event);
        }
      } catch (err) {
        console.error('[callHandler] message handling error:', err.message);
        send(ws, { event: 'ERROR', message: 'Failed to process that — please try again.' });
      }
    });

    ws.on('error', (err) => {
      console.error('[callHandler] WebSocket error:', err.message);
    });
  });

  return wss;
}
