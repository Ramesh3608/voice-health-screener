import { useCallback, useRef, useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket.js';
import { useAudioRecorder } from './hooks/useAudioRecorder.js';
import { useSpeech } from './hooks/useSpeech.js';
import StatusBadge from './components/StatusBadge.jsx';
import CallControls from './components/CallControls.jsx';
import Transcript from './components/Transcript.jsx';
import HealthReport from './components/HealthReport.jsx';

export default function App() {
  const [phase, setPhase] = useState('idle'); // idle | active | ended
  const [status, setStatus] = useState('connecting'); // connecting | thinking | speaking | listening | recording
  const [messages, setMessages] = useState([]);
  const [report, setReport] = useState(null);
  const [banner, setBanner] = useState(null);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const { speak, cancel: cancelSpeech } = useSpeech();

  const speakReply = useCallback(
    (text) => {
      setStatus('speaking');
      speak(text, {
        onEnd: () => {
          if (phaseRef.current === 'active') setStatus('listening');
        },
      });
    },
    [speak]
  );

  const handleWsEvent = useCallback(
    (payload) => {
      switch (payload.event) {
        case 'STATUS':
          break;

        case 'AGENT_TEXT':
          // Reserved for the opening greeting and silence nudges — regular
          // turns arrive via TRANSCRIPT_UPDATE.
          setMessages((prev) => [...prev, { role: 'assistant', text: payload.text }]);
          speakReply(payload.text);
          break;

        case 'TRANSCRIPT_UPDATE':
          setMessages((prev) => [...prev, { role: payload.role, text: payload.text }]);
          if (payload.role === 'assistant') {
            speakReply(payload.text);
          }
          break;

        case 'REPORT_GENERATED':
          setReport(payload.report);
          break;

        case 'CALL_ENDED':
          setPhase('ended');
          break;

        case 'ERROR':
          setBanner(payload.message);
          setStatus((prev) => (prev === 'thinking' ? 'listening' : prev));
          break;

        default:
          break;
      }
    },
    [speakReply]
  );

  const { connect, disconnect, sendJSON, sendAudio } = useWebSocket(handleWsEvent);

  const handleAudioStop = useCallback(
    (blob) => {
      setStatus('thinking');
      sendAudio(blob);
    },
    [sendAudio]
  );

  const { isRecording, startRecording, stopRecording, micError } = useAudioRecorder(handleAudioStop);

  const handleStartCall = useCallback(async () => {
    setBanner(null);
    setStatus('connecting');
    setPhase('active');
    try {
      await connect();
      sendJSON({ event: 'START_CALL' });
      setStatus('thinking');
    } catch (err) {
      setBanner('Could not connect to the call server. Please check your connection and try again.');
      setPhase('idle');
    }
  }, [connect, sendJSON]);

  const handleEndCall = useCallback(() => {
    if (isRecording) stopRecording();
    cancelSpeech();
    setStatus('thinking');
    sendJSON({ event: 'END_CALL' });
  }, [cancelSpeech, isRecording, sendJSON, stopRecording]);

  const handleRestart = useCallback(() => {
    disconnect();
    cancelSpeech();
    setPhase('idle');
    setStatus('connecting');
    setMessages([]);
    setReport(null);
    setBanner(null);
  }, [cancelSpeech, disconnect]);

  return (
    <div className="min-h-screen bg-mist">
      <header className="border-b border-line bg-paper/70 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal font-display text-sm font-semibold text-white">
              A
            </div>
            <div>
              <p className="font-display text-lg leading-none text-ink">Ava</p>
              <p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft/70">
                Voice Health Intake
              </p>
            </div>
          </div>
          {phase === 'active' && <StatusBadge status={status} />}
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col items-center px-6 py-16">
        {banner && (
          <div className="mb-6 w-full max-w-xl rounded-xl border border-coral/30 bg-coral-soft px-4 py-3 font-body text-sm text-coral">
            {banner}
          </div>
        )}

        {phase === 'idle' && (
          <div className="flex flex-col items-center gap-8 text-center">
            <div>
              <h1 className="font-display text-4xl font-medium text-ink">
                A quick health check-in,
                <br /> before you see the doctor.
              </h1>
              <p className="mt-4 max-w-md font-body text-ink-soft">
                Ava will ask a few short questions about how you're feeling. Speak naturally —
                she'll adapt to your answers and put together a summary for your clinician.
              </p>
            </div>
            <CallControls phase="idle" onStartCall={handleStartCall} />
          </div>
        )}

        {phase === 'active' && (
          <div className="grid w-full gap-10 sm:grid-cols-[minmax(0,1fr)_320px]">
            <div className="order-2 flex flex-col items-center justify-center gap-2 sm:order-1">
              <CallControls
                phase={phase}
                status={status}
                isRecording={isRecording}
                onStartCall={handleStartCall}
                onEndCall={handleEndCall}
                onStartRecording={startRecording}
                onStopRecording={stopRecording}
                micError={micError}
              />
            </div>
            <div className="order-1 h-96 rounded-2xl border border-line bg-mist/60 p-4 sm:order-2">
              <Transcript messages={messages} />
            </div>
          </div>
        )}

        {phase === 'ended' && (
          <HealthReport report={report} onRestart={handleRestart} />
        )}
      </main>
    </div>
  );
}
