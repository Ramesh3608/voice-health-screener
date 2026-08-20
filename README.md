# Ava — Voice Health Intake Screener

A web app where a user has a live, push-to-talk voice conversation with an AI agent (Ava) that
conducts a short health screening intake. Once the call ends, the app generates a structured
health report summarizing what was discussed.

Built for the Sasahyog Technologies technical assessment.

## What it does

- **Start Call** kicks off a WebSocket session. Ava greets the user (spoken aloud) and asks for
  their name.
- The user taps the mic, speaks their answer, taps again to stop. Their turn is transcribed,
  sent to the LLM along with the full conversation history, and Ava's reply is spoken back
  automatically.
- Ava adapts: if an answer is vague, she asks a natural follow-up instead of reading a fixed
  script. She tracks what's already been answered and won't repeat questions.
- **End Call** synthesizes the transcript into a structured report (patient name, chief
  complaint, duration, severity, associated symptoms, summary, and any flagged follow-up).
  Short or empty calls are handled gracefully — the report reflects limited information instead
  of crashing.

## Tech stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express + `ws` (WebSockets)
- **Transport**: WebSocket session per call. Audio is sent as a binary frame per user turn
  (push-to-talk: "user speaks → sent for processing → AI responds → back to the user"), not one
  recording uploaded at the end of the whole call.
- **Speech-to-Text**: [Groq](https://console.groq.com) hosted Whisper (`whisper-large-v3-turbo`)
- **LLM**: [Groq](https://console.groq.com) (`openai/gpt-oss-120b`)
- **Text-to-Speech**: the browser's built-in [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis)
  (`SpeechSynthesis`) — runs entirely client-side, no API key or paid tier required
- Language: English

## Project structure

```
voice-health-screener/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/        # CallControls, StatusBadge, Transcript, HealthReport
│   │   ├── hooks/              # useAudioRecorder, useWebSocket, useSpeech
│   │   └── App.jsx             # Call state machine
│   └── .env.example
└── server/                    # Node.js backend
    ├── src/
    │   ├── config/env.js       # Loads API keys from .env
    │   ├── services/           # sttService, llmService, reportService
    │   ├── websocket/callHandler.js  # Per-turn STT → LLM orchestration
    │   └── server.js           # Express + WebSocket entry point
    └── .env.example
```

## WebSocket protocol

**Client → Server**
- `{"event":"START_CALL"}` — begins the session, triggers Ava's opening greeting
- Binary frame — one full user utterance (webm audio), sent when the user stops recording
- `{"event":"END_CALL"}` — ends the call and requests the report

**Server → Client**
- `{"event":"STATUS","data":"CONNECTED"}`
- `{"event":"AGENT_TEXT","text":"..."}` — Ava's opening greeting, or a "didn't catch that" nudge
  on silence/unclear audio. The client speaks this text aloud via `SpeechSynthesis`.
- `{"event":"TRANSCRIPT_UPDATE","role":"user"|"assistant","text":"..."}` — each turn. Assistant
  turns are also spoken aloud client-side.
- `{"event":"REPORT_GENERATED","report":{...}}`
- `{"event":"CALL_ENDED"}`
- `{"event":"ERROR","message":"..."}` — non-fatal; the call keeps running

## Failure handling

- **Silence / unclear audio**: if Whisper returns an empty or near-empty transcript, the app
  asks the user to repeat themselves instead of sending garbage to the LLM or losing the turn.
- **STT/LLM failures**: each stage is wrapped independently — an LLM failure rolls back the
  pending user turn and asks the user to try again rather than corrupting conversation history.
- **TTS failures**: `SpeechSynthesis` runs locally in the browser, so there's no network call to
  fail mid-conversation; if the browser doesn't support it, the app still shows Ava's text reply.
- **Short/incomplete calls**: ending the call with zero or one exchange returns a report with
  `status: "INCOMPLETE"` or `"PARTIAL"` and explicit "Not provided" fields, rather than crashing
  or fabricating data.

## Local setup

### Prerequisites
- Node.js 18+ or 20+
- A free [Groq](https://console.groq.com/keys) API key
- A modern browser with Web Speech API support (Chrome, Edge, or Brave recommended — Firefox's
  support is inconsistent)

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
# edit .env and paste in GROQ_API_KEY
npm run dev
```

The server starts on `http://localhost:8080` (WebSocket at `ws://localhost:8080`).

### 2. Frontend

```bash
cd client
npm install
cp .env.example .env
# .env already points to ws://localhost:8080 for local dev — no changes needed
npm run dev
```

Open `http://localhost:5173`, click **Start Call**, and allow microphone access.

## Deployment

- **Backend → Render**: create a new Web Service from this repo's `server/` directory.
  Build command: `npm install`. Start command: `npm start`. Add `GROQ_API_KEY` and
  `CLIENT_ORIGIN` (your deployed Vercel URL) as environment variables.
- **Frontend → Vercel**: import this repo, set the root directory to `client/`. Add
  `VITE_WS_URL` as an environment variable pointing to `wss://<your-render-service>.onrender.com`.

## What I'd improve with more time

- A higher-quality TTS voice (started with ElevenLabs, but their free tier no longer permits any
  premade/library/cloned voice over the API without a paid plan — see note below). Browser
  `SpeechSynthesis` was the pragmatic fallback to keep the pipeline fully free and working.
- True streaming/full-duplex audio (currently push-to-talk per turn) with barge-in support so
  the user can interrupt Ava mid-sentence.
- Auto language detection and mid-call English/Hindi switching.
- Client-side silence/VAD detection to auto-stop recording instead of a manual tap.
- Persisting call sessions (currently in-memory only, lost on server restart).

### Note on TTS provider choice

The original plan used ElevenLabs for higher-quality speech. In practice, their free tier turned
out to block every path to a usable voice via the API: Voice Library voices require a paid plan,
Default (premade) voices are only available to accounts created before March 2026, and even
Instant Voice Cloning requires a paid plan to actually generate audio with the cloned voice. This
is documented at [elevenlabs.io/docs/overview/capabilities/voices](https://elevenlabs.io/docs/overview/capabilities/voices).
Given the assessment's time constraints, `SpeechSynthesis` was used instead — it's free, requires
no signup, and keeps the STT → LLM pipeline fully functional and demonstrable end to end.
