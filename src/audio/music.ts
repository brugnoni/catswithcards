// Looping music: one track at a time, crossfaded when the screen changes.
// A missing file, a failed decode or a browser without audio is skipped silently.

import type { Audio } from './audio';

export type Track = 'map' | 'fight' | 'boss';

export interface Music {
  /** The track to play; nothing plays until the audio context is running (after a user gesture). */
  play(track: Track): void;
}

const FADE = 1;

/** `fetchFile` is a parameter so tests need no network. */
export function createMusic(
  audio: Audio,
  fetchFile: typeof fetch = (url) => fetch(url),
  baseUrl = import.meta.env.BASE_URL,
): Music {
  const buffers = new Map<Track, Promise<AudioBuffer | null>>();
  let wanted: Track | null = null;
  let current: { track: Track; gain: GainNode; source: AudioBufferSourceNode } | null = null;
  let watching = false;

  const load = (context: AudioContext, track: Track) => {
    let buffer = buffers.get(track);
    if (!buffer) {
      buffer = fetchFile(`${baseUrl}music/${track}.ogg`)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject()))
        .then((bytes) => context.decodeAudioData(bytes))
        .catch(() => null);
      buffers.set(track, buffer);
    }
    return buffer;
  };

  const sync = async () => {
    const track = wanted;
    const context = audio.context();
    const out = audio.input('music');
    if (!track || !context || !out) return;
    if (context.state !== 'running') {
      if (!watching) {
        watching = true;
        context.addEventListener('statechange', () => void sync());
      }
      return;
    }
    if (current?.track === track) return;
    const buffer = await load(context, track);
    if (!buffer || wanted !== track || current?.track === track) return;
    const now = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE);
    gain.connect(out);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start(now);
    if (current) {
      const old = current;
      old.gain.gain.setValueAtTime(1, now);
      old.gain.gain.linearRampToValueAtTime(0, now + FADE);
      old.source.stop(now + FADE);
    }
    current = { track, gain, source };
  };

  return {
    play(track) {
      wanted = track;
      void sync();
    },
  };
}
