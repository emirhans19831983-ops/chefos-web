/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a crisp kitchen/waiter bell chime using Web Audio API (works offline).
 */
export function playChefChime(kind: 'order' | 'call' | 'bill'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tones =
    kind === 'order'
      ? [
          { freq: 587.33, start: 0, dur: 0.16 },
          { freq: 880, start: 0.14, dur: 0.28 },
        ]
      : kind === 'bill'
      ? [
          { freq: 659.25, start: 0, dur: 0.18 },
          { freq: 523.25, start: 0.18, dur: 0.24 },
        ]
      : [
          { freq: 783.99, start: 0, dur: 0.12 },
          { freq: 783.99, start: 0.16, dur: 0.12 },
          { freq: 1046.5, start: 0.32, dur: 0.22 },
        ];

  tones.forEach(({ freq, start, dur }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'order' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + start);

    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.04);
  });
}
