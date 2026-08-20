import { useCallback, useRef } from 'react';

/**
 * Wraps the browser's built-in SpeechSynthesis API so we don't need a paid
 * TTS provider. Cancels any in-flight utterance before starting a new one
 * so replies never overlap.
 */
export function useSpeech() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const utteranceRef = useRef(null);

  const speak = useCallback(
    (text, { onEnd } = {}) => {
      if (!supported || !text) {
        onEnd?.();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => onEnd?.();
      utterance.onerror = () => onEnd?.();

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [supported]
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  return { speak, cancel, supported };
}
