import { useCallback, useEffect, useState } from 'react'
import { QUESTIONS } from '../data/questions'
import { logAnswer } from './studylog'

export type QStat = { right: number; wrong: number; last: boolean | null }

export type Save = {
  xp: number
  bestCombo: number
  stats: Record<number, QStat>
  flags: number[] // 復習フラグ
  settings: { sound: boolean; shuffle: boolean }
  bestExam: number // 本番シミュレーション最高得点
  examCount: number
}

const KEY = 'rinsho-quest-v1'

const DEFAULT: Save = {
  xp: 0,
  bestCombo: 0,
  stats: {},
  flags: [],
  settings: { sound: true, shuffle: true },
  bestExam: 0,
  examCount: 0,
}

function load(): Save {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT
    const p = JSON.parse(raw)
    return { ...DEFAULT, ...p, settings: { ...DEFAULT.settings, ...(p.settings ?? {}) } }
  } catch {
    return DEFAULT
  }
}

export function useSave() {
  const [save, setSave] = useState<Save>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(save))
    } catch {
      /* 容量超過・プライベートモードなどは無視 */
    }
  }, [save])

  const update = useCallback((fn: (s: Save) => Save) => setSave((s) => fn(s)), [])

  const record = useCallback((id: number, ok: boolean, gainXp: number, combo: number) => {
    const cat = QUESTIONS.find((q) => q.id === id)?.cat
    if (cat) logAnswer(cat, ok)
    setSave((s) => {
      const cur = s.stats[id] ?? { right: 0, wrong: 0, last: null }
      return {
        ...s,
        xp: s.xp + gainXp,
        bestCombo: Math.max(s.bestCombo, combo),
        stats: {
          ...s.stats,
          [id]: { right: cur.right + (ok ? 1 : 0), wrong: cur.wrong + (ok ? 0 : 1), last: ok },
        },
      }
    })
  }, [])

  const toggleFlag = useCallback((id: number) => {
    setSave((s) => ({
      ...s,
      flags: s.flags.includes(id) ? s.flags.filter((x) => x !== id) : [...s.flags, id],
    }))
  }, [])

  const reset = useCallback(() => setSave(DEFAULT), [])

  return { save, update, record, toggleFlag, reset }
}

// ---- ゲーム計算 ----
export const XP_PER_LEVEL = 150
export const levelOf = (xp: number) => 1 + Math.floor(xp / XP_PER_LEVEL)
export const levelProgress = (xp: number) => (xp % XP_PER_LEVEL) / XP_PER_LEVEL

const TITLES: [number, string][] = [
  [1, '臨床医学の見習い'],
  [3, '診察の弟子'],
  [5, '反射の使い手'],
  [8, '神経診察の達人'],
  [12, '臨床医学の賢者'],
  [16, '臨床医学総論マスター'],
]
export const titleOf = (lv: number) => [...TITLES].reverse().find(([n]) => lv >= n)![1]

export const masteredCount = (s: Save) => QUESTIONS.filter((q) => s.stats[q.id]?.last === true).length
export const masteryPct = (s: Save) => Math.round((masteredCount(s) / QUESTIONS.length) * 100)
export const catMastered = (s: Save, cat: number) =>
  QUESTIONS.filter((q) => q.cat === cat && s.stats[q.id]?.last === true).length
export const revengeIds = (s: Save) =>
  QUESTIONS.filter((q) => s.stats[q.id]?.last === false || s.flags.includes(q.id)).map((q) => q.id)

export const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
