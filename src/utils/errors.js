function unwrapDetail(detail) {
  if (!detail) return null;
  const quoted = String(detail).match(/^\[\s*['"](.*)['"]\s*\]$/s);
  return quoted ? quoted[1] : String(detail);
}

// Errors arrive as a JSON list of {message, detail}.
export function mutationErrorText(raw) {
  if (!raw) return null;
  let entries = raw;
  if (typeof raw === 'string') {
    try { entries = JSON.parse(raw); } catch (e) { return raw; }
  }
  const list = (Array.isArray(entries) ? entries : [entries]).filter(Boolean);
  const texts = list.map((e) => (typeof e === 'string' ? e : unwrapDetail(e.detail) || e.message)).filter(Boolean);
  return texts.length ? [...new Set(texts)].join('\n') : String(raw);
}
