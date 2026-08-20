import { useEffect, useRef } from 'react';

export default function Transcript({ messages }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-1 py-2">
      {messages.length === 0 && (
        <p className="font-mono text-xs text-ink-soft/60">Transcript will appear here as you talk.</p>
      )}
      {messages.map((msg, i) => (
        <div
          key={i}
          className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-body text-sm leading-relaxed ${
            msg.role === 'assistant'
              ? 'self-start bg-teal-soft text-teal-deep'
              : 'self-end bg-paper text-ink shadow-sm'
          }`}
        >
          <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-wide text-ink-soft/60">
            {msg.role === 'assistant' ? 'Ava' : 'You'}
          </span>
          {msg.text}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
