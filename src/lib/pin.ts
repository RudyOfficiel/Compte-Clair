/**
 * Local app-lock code. This is a convenience lock for the device, not a
 * replacement for the screen lock of the phone or the computer.
 */
export async function hashPin(pin: string): Promise<string> {
  const payload = `compte-clair::v1::${pin}`;
  try {
    if (globalThis.crypto?.subtle) {
      const bytes = new TextEncoder().encode(payload);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fall through to the deterministic local hash below.
  }
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

export async function verifyPin(pin: string, pinHash: string | null | undefined): Promise<boolean> {
  if (!pinHash) return false;
  const candidate = await hashPin(pin);
  return candidate === pinHash;
}

export function isPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
