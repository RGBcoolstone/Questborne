export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}
/** Players saved under the project's earlier prefix (sh_*) keep their progress under Questborne (qb_*). */
export function migrateOldKeys(): void {
  try {
    for (const k of ['email', 'player', 'game', 'session']) {
      const old = localStorage.getItem(`sh_${k}`);
      if (old !== null && localStorage.getItem(`qb_${k}`) === null) localStorage.setItem(`qb_${k}`, old);
    }
  } catch {
    /* ignore */
  }
}
