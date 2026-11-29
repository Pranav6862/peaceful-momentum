"""Synthesise the task-completion cue.

Everything here is generated from sine waves, so the result is original work
with no third-party source.

The sound is a warm swell, not a struck bell. What made the previous version
feel sharp was an instant onset and strong upper harmonics — the two features
that define a bell. Both are gone here:

  * every note swells in over ~120 ms instead of snapping on
  * only a fundamental and a quiet octave, nothing at 3x (the ringing part)
  * the chord is a fifth and a major sixth, which is open rather than resolved
  * a gentle low pass removes what edge remains

The result breathes in and out rather than being struck.
"""

import array
import math
import wave

RATE = 22050
DURATION = 1.45
PEAK = 0.86


def voice(freq, start, amp, swell, tau):
    """One soft note: slow swell, warm decay, only low partials."""
    # A fundamental and a quiet octave. No 3rd harmonic: that is the partial
    # that gives bells their metallic ring.
    partials = [
        (1.0, 1.00, 1.00),
        (2.0, 0.10, 0.70),
    ]
    n_start = int(start * RATE)
    n_total = int(DURATION * RATE)
    for i in range(n_start, n_total):
        t = (i - n_start) / RATE
        # Smooth swell in, exponential decay out. sin^2 gives a curved rise
        # with no corner at the top.
        rise = math.sin(min(1.0, t / swell) * math.pi / 2) ** 2
        env = math.exp(-t / tau)
        value = 0.0
        for mult, level, decay in partials:
            value += amp * level * rise * (env ** decay) * math.sin(
                2 * math.pi * freq * mult * t
            )
        samples[i] += value


samples = [0.0] * int(DURATION * RATE)

# A5 and E6: a fifth. Warm and open, sitting above speech so it reads as a
# small lift rather than a sound effect competing with the room.
voice(440.00, 0.00, 1.00, swell=0.13, tau=0.55)   # A4, the body
voice(659.26, 0.07, 0.55, swell=0.16, tau=0.48)   # E5, the lift
voice(880.00, 0.14, 0.22, swell=0.20, tau=0.40)   # A5, a quiet shimmer

# Gentle low pass: 2.2 kHz keeps the warmth and removes the upper edge.
cutoff_hz = 2200.0
w = 2 * math.pi * cutoff_hz / RATE
alpha = w / (w + 1)
previous = 0.0
for i, value in enumerate(samples):
    previous += alpha * (value - previous)
    samples[i] = previous

# Long fade so the tail dissolves instead of stopping.
fade = int(0.35 * RATE)
for i in range(fade):
    samples[len(samples) - fade + i] *= 1.0 - (i / fade)

peak = max(abs(s) for s in samples) or 1.0
samples = [s / peak * PEAK for s in samples]

pcm = array.array('h', (int(max(-1.0, min(1.0, s)) * 32767) for s in samples))

wav_path = 'public/audio/soft-bloom.wav'
with wave.open(wav_path, 'wb') as out:
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(RATE)
    out.writeframes(pcm.tobytes())
print(f'wrote {wav_path} ({len(pcm.tobytes()) / 1024:.0f} KB)')

# Encode to MP3 so the cue costs about 12 KB rather than 60 KB of offline
# cache. Requires `pip install lameenc`; skipped cleanly if unavailable.
try:
    import lameenc
except ImportError:
    print('lameenc not installed; leaving the WAV only')
else:
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(96)
    encoder.set_in_sample_rate(RATE)
    encoder.set_channels(1)
    encoder.set_quality(2)
    audio = encoder.encode(pcm.tobytes()) + encoder.flush()

    mp3_path = 'public/audio/soft-bloom.mp3'
    with open(mp3_path, 'wb') as out:
        out.write(audio)
    print(f'wrote {mp3_path} ({len(audio) / 1024:.1f} KB)')
