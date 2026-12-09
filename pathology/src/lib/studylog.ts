// 学習ログ:日付ごと・科目ごと・章ごとに「正解数/不正解数」だけを集計して端末に保存する(TOPページで表示)
export const SUBJ = 'p'
const KEY = 'study-log-v1'
type Log = Record<string, Record<string, Record<string, [number, number]>>>

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function logAnswer(cat: number, ok: boolean) {
  try {
    const log: Log = JSON.parse(localStorage.getItem(KEY) || '{}')
    const day = (log[today()] ??= {})
    const sub = (day[SUBJ] ??= {})
    const c = (sub[cat] ??= [0, 0])
    c[ok ? 0 : 1]++
    const keys = Object.keys(log).sort()
    while (keys.length > 120) delete log[keys.shift()!]
    localStorage.setItem(KEY, JSON.stringify(log))
  } catch {
    /* 保存できない環境では無視 */
  }
}
