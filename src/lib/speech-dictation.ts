type RecognitionResult = { [index: number]: { transcript: string } };

export type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export function joinDictation(draft: string, transcript: string) {
  const text = transcript.trim();
  return text ? [draft.trimEnd(), text].filter(Boolean).join(" ") : draft;
}

/** Own one browser recognition session. Results replace the session's interim text. */
export function createSpeechDictation(options: {
  create: () => BrowserRecognition;
  language: string;
  onText: (text: string) => void;
  onListening: (listening: boolean) => void;
  onError: (code: string) => void;
}) {
  let current: BrowserRecognition | null = null;
  function detach(recognition: BrowserRecognition) {
    recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
  }
  function cancel() {
    const recognition = current;
    current = null;
    if (!recognition) return;
    detach(recognition);
    try { recognition.abort(); } catch { /* Already stopped. */ }
  }
  return {
    start() {
      if (current) return false;
      let recognition: BrowserRecognition;
      try { recognition = options.create(); }
      catch { options.onError("start-failed"); return false; }
      current = recognition;
      recognition.lang = options.language;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onstart = () => { if (current === recognition) options.onListening(true); };
      recognition.onresult = (event) => {
        if (current !== recognition) return;
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const text = event.results[i][0]?.transcript?.trim();
          if (text) parts.push(text);
        }
        options.onText(parts.join(" "));
      };
      recognition.onerror = (event) => {
        if (current !== recognition) return;
        current = null;
        detach(recognition);
        options.onListening(false);
        options.onError(event.error);
      };
      recognition.onend = () => {
        if (current !== recognition) return;
        current = null;
        detach(recognition);
        options.onListening(false);
      };
      try { recognition.start(); return true; }
      catch {
        current = null;
        detach(recognition);
        options.onListening(false);
        options.onError("start-failed");
        return false;
      }
    },
    stop() {
      try { current?.stop(); }
      catch { cancel(); options.onListening(false); }
    },
    cancel,
  };
}
