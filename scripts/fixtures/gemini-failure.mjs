// Loaded only by the fallback integration test.
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.hostname === "generativelanguage.googleapis.com") {
    return Response.json({
      error: { code: 401, status: "UNAUTHENTICATED", message: "Test provider rejected AQ.test-fallback-key." },
    }, { status: 401 });
  }
  return originalFetch(input, init);
};
