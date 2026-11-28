import { useEffect, useRef, useState } from 'react';

// A quiet field recording, CC0 licensed. See public/audio/CREDITS.md.
export function useQuietSoundscape() {
  const context = useRef<AudioContext | null>(null);
  const output = useRef<GainNode | null>(null);
  const request = useRef(0);
  const volumeRef = useRef(12);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(12);
  const [message, setMessage] = useState('');

  const stop = () => {
    request.current++;
    const audio = context.current;
    context.current = null;
    output.current = null;
    if (audio) void audio.close().catch(() => {});
    setPlaying(false);
  };

  useEffect(() => () => {
    request.current++;
    if (context.current) void context.current.close().catch(() => {});
    context.current = null;
    output.current = null;
  }, []);

  const play = async () => {
    if (context.current) return;
    const currentRequest = ++request.current;
    try {
      const audio = new AudioContext();
      context.current = audio;
      // Resume in the user gesture, before loading the recording.
      const resume = audio.resume();
      setPlaying(true);
      setMessage('');
      const response = await fetch('/audio/gentle-stream.mp3');
      if (!response.ok) throw new Error('Could not load sound');
      const buffer = await audio.decodeAudioData(await response.arrayBuffer());
      await resume;
      if (currentRequest !== request.current) return;
      if (audio.state !== 'running') throw new Error('Audio unavailable');

      // Blend the end into the beginning so the loop does not make a hard cut.
      const overlap = Math.min(Math.floor(audio.sampleRate * 3), Math.floor(buffer.length / 3));
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < overlap; i++) {
          const amount = i / overlap;
          const end = buffer.length - overlap + i;
          data[end] = data[end] * (1 - amount) + data[i] * amount;
        }
      }
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = overlap / audio.sampleRate;
      source.loopEnd = buffer.duration;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0, audio.currentTime);
      gain.gain.linearRampToValueAtTime(volumeRef.current / 100, audio.currentTime + 2);
      output.current = gain;
      source.connect(gain);
      gain.connect(audio.destination);
      source.start();
    } catch {
      if (currentRequest !== request.current) return;
      stop();
      setMessage('Sound could not start. Please try again.');
    }
  };

  const changeVolume = (value: number) => {
    setVolume(value);
    volumeRef.current = value;
    if (output.current && context.current) {
      output.current.gain.cancelScheduledValues(context.current.currentTime);
      output.current.gain.setTargetAtTime(value / 100, context.current.currentTime, 0.1);
    }
  };

  return { playing, volume, message, play, stop, changeVolume };
}

export function QuietSoundscape({ darkMode, sound }: { darkMode: boolean; sound: ReturnType<typeof useQuietSoundscape> }) {
  const { playing, volume, message, play, stop, changeVolume } = sound;
  return (
    <div className={`flex items-center gap-2 rounded-full border px-1 py-1 backdrop-blur-sm ${darkMode ? 'border-[#2e2e3e] bg-[#1e1e2e]/90' : 'border-rose-100/70 bg-white/90'}`}>
      <button type="button" onClick={playing ? stop : () => void play()} aria-pressed={playing}
        aria-label={playing ? 'Pause focus sound' : 'Play focus sound'} title={playing ? 'Pause focus sound' : 'Play focus sound'}
        className={`w-10 h-10 flex-shrink-0 rounded-full text-[16px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${darkMode ? 'text-rose-100 hover:bg-[#2a2a3e]' : 'text-slate-600 hover:bg-rose-50'}`}>
        {playing ? '❚❚' : (
          <svg className="mx-auto" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />
          </svg>
        )}
      </button>
      {playing && (
        <label className={`w-36 pr-3 flex items-center gap-2 text-[12px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
          <span className="sr-only">Volume</span>
          <input type="range" min="0" max="100" value={volume} onChange={(e) => changeVolume(Number(e.target.value))}
            aria-label="Sound volume" className="min-w-0 flex-1 sound-volume"
            style={{ background: `linear-gradient(to right, ${darkMode ? '#db9eb4' : '#c77d97'} ${volume}%, ${darkMode ? '#55505c' : '#ded5d5'} ${volume}%)` }} />
          <span className="w-9 text-right tabular-nums">{volume}%</span>
        </label>
      )}
      {message && <p role="status" className={`text-[12px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{message}</p>}
    </div>
  );
}
