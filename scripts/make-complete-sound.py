"""Synthesise the task-completion cue.

Everything here is generated from sine waves, so the result is original work
with no third-party source. It is a soft two-note bloom: a low note that rings,
then a quieter fifth above it, both decaying like a struck bell. Nothing
percussive, nothing bright.

Written as a script rather than hand-tuned binary so the sound can be
regenerated or adjusted by changing numbers.
"""

import array
import math
import struct
import wave

RATE = 22050          # plenty for a cue that lives below 4 kHz
DURATION = 0.95
PEAK = 0.88


def bell(freq, start, amp, tau):
    """One struck tone: fast attack, exponential decay, few harmonics."""
    partials = [
        # (multiple of the fundamental, relative level, relative decay)
        (1.0, 1.00, 1.00),
        (2.0, 0.22, 0.62),
        (3.0, 0.06, 0.42),
    ]
    n_start = int(start * RATE)
    n_total = int(DURATION * RATE)
    for i in range(n_start, n_total):
        t = (i - n_start) / RATE
        # 6 ms attack so the onset is soft rather than a click
        attack = min(1.0, t / 0.006) if t < 0.006 else 1.0
        if t < 0.006:
            attack = t / 0.006
        value = 0.0
        for mult, level, decay in partials:
            env = math.exp(-t / (tau * decay))
            value += amp * level * attack * env * math.sin(2 * math.pi * freq * mult * t)
        samples[i] += value


samples = [0.0] * int(DURATION * RATE)

# F5 then C6 — a fifth apart, so the pair sounds open rather than resolved.
bell(698.46, 0.00, 1.00, 0.34)   # F5
bell(1046.50, 0.11, 0.42, 0.30)  # C6, quieter and slightly later

# One-pole low pass to take the edge off the harmonics.
cutoff_hz = 3200.0
alpha = (2 * math.pi * cutoff_hz / RATE) / (2 * math.pi * cutoff_hz / RATE + 1)
previous = 0.0
for i, value in enumerate(samples):
    previous += alpha * (value - previous)
    samples[i] = previous

# Fade the tail to silence so the buffer never ends on a step.
fade = int(0.12 * RATE)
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

# Encode to MP3 so the cue costs about 12 KB rather than 41 KB of offline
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
