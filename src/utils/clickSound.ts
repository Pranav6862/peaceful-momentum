// Short CC0 interface sounds, credited in public/audio/CREDITS.md.
// Web Audio avoids starting a separate media player for every tap.
const urls = { click: '/audio/soft-key-v2.wav', complete: '/audio/dreamy-complete-clear.mp3' } as const;
type SoundKind = keyof typeof urls;
const files = new Map<SoundKind, Promise<ArrayBuffer>>();
const buffers = new Map<SoundKind, Promise<AudioBuffer>>();
const sources = new Set<AudioBufferSourceNode>();
let context: AudioContext | null = null;
let generation = 0;
let latestTap = 0;

function loadFile(kind: SoundKind): Promise<ArrayBuffer> {
  const existing = files.get(kind);
  if (existing) return existing;
  const request = fetch(urls[kind]).then((response) => {
    if (!response.ok) throw new Error('Could not load sound');
    return response.arrayBuffer();
  }).catch((error) => { files.delete(kind); throw error; });
  files.set(kind, request);
  return request;
}

export function preloadGentleClicks(): void {
  for (const kind of ['click', 'complete'] as const) void loadFile(kind).catch(() => {});
}

export function stopGentleClicks(): void {
  generation++;
  for (const source of sources) {
    try { source.stop(); } catch { /* Already stopped. */ }
  }
  sources.clear();
  const current = context;
  context = null;
  buffers.clear();
  if (current) void current.close().catch(() => {});
}

export async function playGentleClick(kind: SoundKind = 'click'): Promise<boolean> {
  try {
    const audio = context ?? (context = new AudioContext());
    const currentGeneration = generation;
    const tap = ++latestTap;
    // Resume synchronously inside the tap before awaiting file loading.
    const resume = audio.state === 'running' ? Promise.resolve() : audio.resume();
    let decoding = buffers.get(kind);
    if (!decoding) {
      decoding = loadFile(kind).then((bytes) => audio.decodeAudioData(bytes.slice(0)));
      buffers.set(kind, decoding);
      void decoding.catch(() => { if (buffers.get(kind) === decoding) buffers.delete(kind); });
    }
    const [buffer] = await Promise.all([decoding, resume]);
    if (generation !== currentGeneration || tap !== latestTap || audio.state !== 'running') return false;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = 0.06;
    source.connect(gain);
    gain.connect(audio.destination);
    sources.add(source);
    source.onended = () => { sources.delete(source); source.disconnect(); gain.disconnect(); };
    source.start();
    return true;
  } catch {
    return false;
  }
}
