export type Mode = 'stage' | 'boss' | 'exam' | 'revenge' | 'basic'

export type QuizConfig = {
  mode: Mode
  title: string
  ids: number[]
  cat?: number
  monster?: string
  plain?: boolean
}

export type Summary = {
  cfg: QuizConfig
  results: { id: number; ok: boolean }[]
  total: number
  maxCombo: number
  xpGained: number
  defeated: boolean // HP切れ
  timeUp: boolean
  secondsUsed: number
}
