/**
 * Procedural Web Audio festive celesta chime (zero external audio file dependencies).
 */
export function playFestiveChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Warm celesta arpeggio: C5 -> E5 -> G5 -> B5 -> C6
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now + idx * 0.075);

      const start = now + idx * 0.075;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);

      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 1.2);
      overtone.stop(start + 1.2);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1800);
  } catch {
    // Ignore autoplay or Web Audio restrictions gracefully
  }
}
