/** Only allow short, plain catalog keywords from transcription metadata. */
export function cleanSearchQuery(value: string) {
  const query = value.trim().replace(/\s+/g, " ");
  return query.length <= 100 && /^[a-z0-9][a-z0-9 -]*$/i.test(query) ? query : "";
}
