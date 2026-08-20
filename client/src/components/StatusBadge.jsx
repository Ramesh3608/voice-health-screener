const STATUS_CONFIG = {
  connecting: { label: 'Connecting…', dot: 'bg-ink-soft' },
  thinking: { label: 'Thinking', dot: 'bg-teal' },
  speaking: { label: 'Ava is speaking', dot: 'bg-sage' },
  listening: { label: 'Your turn', dot: 'bg-coral' },
  recording: { label: 'Recording…', dot: 'bg-coral' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.connecting;
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-1.5 shadow-sm">
      <span className={`h-2 w-2 rounded-full ${config.dot} ${status === 'recording' ? 'animate-pulse' : ''}`} />
      <span className="font-body text-sm font-medium text-ink-soft">{config.label}</span>
    </div>
  );
}
