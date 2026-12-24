/** Typed localStorage wrapper with the `ls2-` key prefix used across the prototype. */

const PREFIX = "ls2-";

export function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function write<T>(key: string, value: T): T {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* quota / private mode — the prototype degrades to in-memory */
  }
  return value;
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/** Read-or-seed: returns the stored value, or writes and returns `initial`. */
export function ensure<T>(key: string, initial: () => T): T {
  const existing = read<T>(key);
  if (existing !== null) return existing;
  return write(key, initial());
}

export function sessionRead<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function sessionWrite<T>(key: string, value: T): T {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
  return value;
}
