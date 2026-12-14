import { useCallback, useEffect, useRef, useState } from 'react';

const SONG_URL = './song.mp3';

export interface LocalSongState {
  isPlaying: boolean;
  volumePct: number;
  togglePlay: () => void;
  unlockPlay: () => void;
  setVolumePct: (pct: number) => void;
}

export function useLocalSong(): LocalSongState {
  const songRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const volumeRef = useRef<number>(0.3);
  const userStoppedRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volumePct, setVolumePctState] = useState(30);

  const applyVolume = useCallback((vol: number) => {
    if (gainRef.current && songRef.current) {
      gainRef.current.gain.value = vol;
      songRef.current.volume = 1;
    } else if (songRef.current) {
      songRef.current.volume = vol;
    }
  }, []);

  const connectGain = useCallback(() => {
    try {
      const song = songRef.current;
      if (!song) return;

      const probe = new Audio();
      probe.volume = 0.5;
      const isAppleTouch =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
      if (probe.volume === 0.5 && !isAppleTouch) return;
      if (window.location.protocol === 'file:') return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!ctxRef.current) {
        const nav = navigator as Navigator & { audioSession?: { type: string } };
        if (nav.audioSession) {
          nav.audioSession.type = 'playback';
        }
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        ctx.createMediaElementSource(song).connect(gain);
        gain.connect(ctx.destination);
        ctxRef.current = ctx;
        gainRef.current = gain;
        applyVolume(volumeRef.current);
      }

      if (ctxRef.current.state !== 'running') {
        ctxRef.current.resume().catch(() => {});
      }
    } catch {
      // Ignore Web Audio restriction or headless audio errors
    }
  }, [applyVolume]);

  useEffect(() => {
    let song: HTMLAudioElement | null = null;
    try {
      song = new Audio(SONG_URL);
      song.loop = true;
      song.preload = 'auto';
      songRef.current = song;
      applyVolume(volumeRef.current);
    } catch {
      return;
    }

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onError = () => setIsPlaying(false);

    song.addEventListener('play', onPlay);
    song.addEventListener('pause', onPause);
    song.addEventListener('error', onError);

    const unlock = (e: Event) => {
      try {
        const target = e.target as HTMLElement | null;
        if (target?.closest?.('#audio-mute-btn, [data-audio-toggle]')) return;
        if (!userStoppedRef.current && song) {
          connectGain();
          song.play().catch(() => {});
        }
      } catch {
        // Ignore playback errors
      }
    };

    const events: (keyof DocumentEventMap)[] = ['click', 'touchend', 'keydown'];
    events.forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));

    try {
      song.play().catch(() => {});
    } catch {
      // Autoplay blocked until gesture
    }

    return () => {
      events.forEach((ev) => document.removeEventListener(ev, unlock));
      if (song) {
        song.removeEventListener('play', onPlay);
        song.removeEventListener('pause', onPause);
        song.removeEventListener('error', onError);
        try {
          song.pause();
          song.src = '';
        } catch {
          // Ignore teardown errors
        }
      }
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      gainRef.current = null;
      songRef.current = null;
    };
  }, [applyVolume, connectGain]);

  const togglePlay = useCallback(() => {
    try {
      const song = songRef.current;
      if (!song) return;
      connectGain();
      const shouldStop = !song.paused;
      userStoppedRef.current = shouldStop;
      if (shouldStop) {
        song.pause();
      } else {
        song.play().catch(() => {});
      }
    } catch {
      setIsPlaying(false);
    }
  }, [connectGain]);

  const unlockPlay = useCallback(() => {
    try {
      const song = songRef.current;
      if (!song || userStoppedRef.current) return;
      connectGain();
      song.play().catch(() => {});
    } catch {
      // Ignore blocked playback
    }
  }, [connectGain]);

  const setVolumePct = useCallback(
    (pct: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      const vol = clamped / 100;
      volumeRef.current = vol;
      setVolumePctState(clamped);
      applyVolume(vol);
    },
    [applyVolume],
  );

  return {
    isPlaying,
    volumePct,
    togglePlay,
    unlockPlay,
    setVolumePct,
  };
}
