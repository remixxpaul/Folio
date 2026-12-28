export interface WorkerPinConfig {
  enabled: boolean;
  pinHash: string;
  salt: string;
  pinLength: number;
  updatedAt: string;
}

function pinStorageKey(uid: string): string {
  return `folio-worker-pin-${uid}`;
}

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const input = `folio-pin-v1:${salt}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback non-cryptographic mixing for constrained environments without Web Crypto
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function loadWorkerPinConfig(uid: string): WorkerPinConfig | null {
  try {
    const raw = localStorage.getItem(pinStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkerPinConfig>;
    if (
      typeof parsed.enabled === 'boolean' &&
      typeof parsed.pinHash === 'string' &&
      typeof parsed.salt === 'string' &&
      parsed.pinHash.length > 0
    ) {
      return {
        enabled: parsed.enabled,
        pinHash: parsed.pinHash,
        salt: parsed.salt,
        pinLength: typeof parsed.pinLength === 'number' ? parsed.pinLength : 4,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export async function saveWorkerPin(uid: string, pin: string): Promise<WorkerPinConfig> {
  const cleaned = pin.replace(/\D/g, '');
  const salt = generateSalt();
  const pinHash = await hashPin(cleaned, salt);
  const config: WorkerPinConfig = {
    enabled: true,
    pinHash,
    salt,
    pinLength: cleaned.length,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(pinStorageKey(uid), JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
  return config;
}

export async function verifyWorkerPin(uid: string, pin: string): Promise<boolean> {
  const config = loadWorkerPinConfig(uid);
  if (!config || !config.enabled) return true;
  const cleaned = pin.replace(/\D/g, '');
  const candidate = await hashPin(cleaned, config.salt);
  return candidate === config.pinHash;
}

export function clearWorkerPin(uid: string): void {
  try {
    localStorage.removeItem(pinStorageKey(uid));
  } catch {
    // ignore storage errors
  }
}
