// Pembatas percobaan sederhana (di memori, per instance). Cukup untuk menahan tebak-tebakan password.
const hits = new Map<string, { n: number; reset: number }>();

/** true = masih boleh, false = terlalu banyak percobaan. */
export function allow(key: string, max = 8, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return true;
  }
  h.n += 1;
  return h.n <= max;
}

export const clientIp = (req: Request) =>
  req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
