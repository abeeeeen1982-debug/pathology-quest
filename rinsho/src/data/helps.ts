import { QUESTIONS } from './questions'

type Help = { hint: string; simple: string; trend?: string }

export function trendOf(id: number): string {
  const q = QUESTIONS.find((x) => x.id === id)
  return q ? `試験ポイント「${q.ref}」から出る内容。` : ''
}

export const helpOf = (id: number): Help => {
  const q = QUESTIONS.find((x) => x.id === id)
  return q ? { hint: q.hint, simple: q.simple, trend: trendOf(id) } : { hint: '', simple: '' }
}
