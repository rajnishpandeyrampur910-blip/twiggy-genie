"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createSpeechDictation, joinDictation, type BrowserRecognition } from "@/lib/speech-dictation";

type RecognitionConstructor = new () => BrowserRecognition;
type SpeechWindow = Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };

function recognitionConstructor() {
  if (typeof window === "undefined" || !window.isSecureContext) return undefined;
  const browser = window as SpeechWindow;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}
const subscribe = () => () => {};
const serverSnapshot = () => false;
const supportedSnapshot = () => Boolean(recognitionConstructor());

function errorMessage(code: string) {
  if (code === "not-allowed" || code === "service-not-allowed") return "Allow microphone access in your browser to dictate.";
  if (code === "audio-capture") return "No microphone was found.";
  if (code === "no-speech") return "No speech was detected. Try the microphone again.";
  return "Dictation stopped. Check your browser’s speech settings and try again.";
}

export function useSpeechDictation(draft: string, setDraft: (text: string) => void) {
  const supported = useSyncExternalStore(subscribe, supportedSnapshot, serverSnapshot);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const controller = useRef<ReturnType<typeof createSpeechDictation> | null>(null);

  const cancel = useCallback(() => {
    controller.current?.cancel();
    controller.current = null;
    setListening(false);
  }, []);
  useEffect(() => () => { controller.current?.cancel(); }, []);

  function toggle() {
    if (controller.current) { controller.current.stop(); return; }
    const Constructor = recognitionConstructor();
    if (!Constructor) { setNotice("Dictation is unavailable in this browser. You can still type your message."); return; }
    setNotice("");
    const base = draft;
    const next = createSpeechDictation({
      create: () => new Constructor(),
      language: navigator.language || "en-IN",
      onText: (text) => setDraft(joinDictation(base, text).slice(0, 6000)),
      onListening: (active) => {
        setListening(active);
        if (!active) controller.current = null;
      },
      onError: (code) => { controller.current = null; setNotice(errorMessage(code)); },
    });
    controller.current = next;
    // Mark the button immediately while the browser requests permission.
    setListening(true);
    if (!next.start()) { controller.current = null; setListening(false); }
  }
  return { supported, listening, notice, toggle, cancel };
}
