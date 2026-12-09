// Web Audio API の軽量効果音(音声ファイル不要)
let ctx: AudioContext | null = null

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new C()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, vol = 0.12) {
  const c = ac()
  if (!c) return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, c.currentTime + start)
  g.gain.setValueAtTime(0.0001, c.currentTime + start)
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur)
  o.connect(g).connect(c.destination)
  o.start(c.currentTime + start)
  o.stop(c.currentTime + start + dur + 0.02)
}

export type Sfx = 'tap' | 'correct' | 'wrong' | 'combo' | 'clear' | 'fail'

export function sfx(kind: Sfx, enabled: boolean, combo = 0) {
  if (!enabled) return
  switch (kind) {
    case 'tap':
      tone(520, 0, 0.05, 'square', 0.05)
      break
    case 'correct': {
      const base = 660 + Math.min(combo, 8) * 40
      tone(base, 0, 0.1, 'triangle')
      tone(base * 1.5, 0.08, 0.16, 'triangle')
      break
    }
    case 'combo':
      tone(880, 0, 0.08, 'triangle')
      tone(1100, 0.07, 0.08, 'triangle')
      tone(1320, 0.14, 0.18, 'triangle')
      break
    case 'wrong':
      tone(220, 0, 0.18, 'sawtooth', 0.1)
      tone(150, 0.12, 0.28, 'sawtooth', 0.1)
      break
    case 'clear':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.2, 'triangle', 0.14))
      break
    case 'fail':
      ;[392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.25, 'sawtooth', 0.09))
      break
  }
}

export const vibrate = (ms: number | number[]) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* 非対応端末は無視 */
  }
}
