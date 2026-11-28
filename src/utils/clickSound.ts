// Short CC0 interface sounds, credited in public/audio/CREDITS.md.
const urls = { click: '/audio/soft-touch-clear.mp3', complete: '/audio/dreamy-complete-clear.mp3' } as const;
type SoundKind = keyof typeof urls;
const players = new Map<SoundKind, HTMLAudioElement>();

function getPlayer(kind: SoundKind): HTMLAudioElement {
  const existing = players.get(kind);
  if (existing) return existing;
  const player = new Audio(urls[kind]);
  player.preload = 'auto';
  players.set(kind, player);
  return player;
}

export function preloadGentleClicks(): void {
  try {
    for (const kind of ['click', 'complete'] as const) getPlayer(kind).load();
  } catch {
    // The sound is optional and may not be supported on every device.
  }
}

export function stopGentleClicks(): void {
  for (const player of players.values()) {
    player.pause();
    try { player.currentTime = 0; } catch { /* Media may not be loaded yet. */ }
  }
}

export function playGentleClick(kind: SoundKind = 'click', volume = 70): Promise<boolean> {
  try {
    const player = getPlayer(kind);
    player.volume = Math.max(0, Math.min(100, volume)) / 100 * 0.8;
    // Invoke play directly in the user's click gesture, not after an async
    // fetch/decode. This is important for browsers with autoplay restrictions.
    player.pause();
    try { player.currentTime = 0; } catch { /* Playback can start once loaded. */ }
    return player.play().then(() => true).catch(() => false);
  } catch {
    return Promise.resolve(false);
  }
}
