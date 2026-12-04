/**
 * SHA-256 when Web Crypto is available, otherwise a fast non-crypto fallback.
 * Passwords and PINs are never stored as plain text.
 */
export async function hashText(input: string): Promise<string> {
  try {
    if (globalThis.crypto?.subtle) {
      const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* fall through */
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function newSalt(): string {
  try {
    if (globalThis.crypto?.getRandomValues) {
      return [...globalThis.crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* fall through */
  }
  return Math.random().toString(36).slice(2);
}
