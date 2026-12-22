import test from "node:test";
import assert from "node:assert/strict";
import { createSpeechDictation, joinDictation } from "../src/lib/speech-dictation.ts";
import { detectVoiceLanguage } from "../src/lib/detect-voice-language.ts";
import { voiceSearchQuery } from "../src/lib/voice-search-query.ts";

function harness() {
  const recognition = {
    start() { this.started = true; },
    stop() { this.stopped = true; },
    abort() { this.aborted = true; },
  };
  const texts = [], listening = [], errors = [];
  const dictation = createSpeechDictation({
    create: () => recognition, language: "hi-IN",
    onText: (text) => texts.push(text),
    onListening: (active) => listening.push(active),
    onError: (error) => errors.push(error),
  });
  return { recognition, dictation, texts, listening, errors };
}

test("dictation updates editable text without submitting or duplicating interim results", () => {
  const h = harness();
  assert(h.dictation.start());
  assert.equal(h.recognition.lang, "hi-IN");
  assert.equal(h.recognition.continuous, false);
  assert.equal(h.recognition.interimResults, true);
  h.recognition.onstart();
  h.recognition.onresult({ results: [[{ transcript: "मुझे" }]] });
  h.recognition.onresult({ results: [[{ transcript: "मुझे डोसा चाहिए" }]] });
  assert.deepEqual(h.texts, ["मुझे", "मुझे डोसा चाहिए"]);
  assert.equal(joinDictation("Lunch", h.texts.at(-1)), "Lunch मुझे डोसा चाहिए");
  h.dictation.stop();
  assert(h.recognition.stopped);
  h.recognition.onend();
  assert.deepEqual(h.listening, [true, false]);
});

test("cancelling detaches stale events and errors end the session", () => {
  const h = harness();
  h.dictation.start();
  const late = h.recognition.onresult;
  h.dictation.cancel();
  assert(h.recognition.aborted);
  late({ results: [[{ transcript: "late" }]] });
  assert.deepEqual(h.texts, []);
  h.dictation.start();
  h.recognition.onerror({ error: "not-allowed" });
  assert.deepEqual(h.errors, ["not-allowed"]);
  assert.deepEqual(h.listening, [false]);
});

test("typed multilingual chat still detects language and catalog terms", () => {
  assert.equal(detectVoiceLanguage("मुझे डोसा चाहिए", "en-IN"), "hi-IN");
  assert.equal(detectVoiceLanguage("Mujhe burger chahiye", "en-IN"), "hi-IN");
  assert.equal(voiceSearchQuery("बिना मूंगफली शाकाहारी डोसा ₹२५०", "hi-IN"), "dosa");
});
