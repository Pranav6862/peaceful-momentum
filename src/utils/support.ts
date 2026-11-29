// Public build-time URLs only. Never put payment credentials in a VITE_ variable.

/**
 * Accepts a public HTTPS link and returns it normalised, or null when it is
 * missing, relative, insecure, or carries embedded credentials.
 */
export function getSupportUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export type SupportLink = { key: 'india' | 'international'; label: string; url: string };

/**
 * Two separate links, because the two providers serve different supporters:
 * an Indian payment page (UPI/cards) and a PayPal page for everyone else.
 * Missing config simply produces fewer links, never a broken one.
 */
export function getSupportLinks(env: {
  india?: unknown;
  international?: unknown;
  legacy?: unknown;
}): SupportLink[] {
  const links: SupportLink[] = [];

  const india = getSupportUrl(env.india);
  if (india) links.push({ key: 'india', label: 'UPI or card (India)', url: india });

  const international = getSupportUrl(env.international);
  if (international) links.push({ key: 'international', label: 'PayPal (international)', url: international });

  if (links.length === 0) {
    const legacy = getSupportUrl(env.legacy);
    if (legacy) links.push({ key: 'india', label: 'Support me ☺️', url: legacy });
  }

  return links;
}
