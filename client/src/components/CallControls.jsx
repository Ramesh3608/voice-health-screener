export default function CallControls({
  phase,
  status,
  isRecording,
  onStartCall,
  onEndCall,
  onStartRecording,
  onStopRecording,
  micError,
}) {
  if (phase === 'idle') {
    return (
      <button
        onClick={onStartCall}
        className="rounded-full bg-teal px-8 py-4 font-body text-base font-semibold text-white shadow-lg shadow-teal/20 transition hover:bg-teal-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      >
        Start Call
      </button>
    );
  }

  const canTalk = status === 'listening' || isRecording;
  const isBusy = status === 'thinking' || status === 'speaking';

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex h-40 w-40 items-center justify-center">
        {isRecording && (
          <>
            <span className="absolute inset-0 rounded-full bg-coral/30 animate-pulseRing" />
            <span className="absolute inset-0 rounded-full bg-coral/30 animate-pulseRing [animation-delay:0.6s]" />
          </>
        )}
        <button
          type="button"
          disabled={!canTalk}
          onClick={isRecording ? onStopRecording : onStartRecording}
          aria-pressed={isRecording}
          aria-label={isRecording ? 'Stop recording' : 'Start speaking'}
          className={`relative z-10 flex h-28 w-28 items-center justify-center rounded-full text-white shadow-xl transition
            ${isRecording ? 'bg-coral' : isBusy ? 'bg-ink-soft/40 cursor-not-allowed' : 'bg-teal hover:bg-teal-deep'}
            ${status === 'speaking' ? 'animate-breathe' : ''}
            focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal`}
        >
          <MicIcon muted={!canTalk} />
        </button>
      </div>

      <p className="max-w-xs text-center font-body text-sm text-ink-soft">
        {isRecording
          ? 'Tap again when you\u2019re done speaking.'
          : isBusy
            ? 'One moment\u2026'
            : 'Tap the mic and speak your answer.'}
      </p>

      {micError && (
        <p className="max-w-xs text-center font-body text-sm text-coral">{micError}</p>
      )}

      <button
        onClick={onEndCall}
        className="font-body text-sm font-medium text-ink-soft underline decoration-line underline-offset-4 transition hover:text-coral"
      >
        End Call
      </button>
    </div>
  );
}

function MicIcon({ muted }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={muted ? 'opacity-60' : ''}
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}
