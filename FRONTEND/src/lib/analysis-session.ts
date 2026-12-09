const SESSION_STORAGE_KEY = "bioseq-mini-analysis-session";
const SESSION_TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export function getAnalysisSessionHeaders(): Record<string, string> {
  const existingToken = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (existingToken && SESSION_TOKEN_PATTERN.test(existingToken)) {
    return { "X-Analysis-Session": existingToken };
  }

  const randomBytes = new Uint8Array(32);
  window.crypto.getRandomValues(randomBytes);
  const token = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  window.localStorage.setItem(SESSION_STORAGE_KEY, token);
  return { "X-Analysis-Session": token };
}
