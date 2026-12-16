import type { R7Q } from './original'
import EXP from './kokushiExp.json'

// 国試の問題に「ヒント」と「解説」を付ける。
//  ・書き下ろし済み(kokushiExp.json)の問題はそれを使う
//  ・まだの問題は、過去問どうしの照合から自動で作る(頻出度・別の問題で正解になる選択肢)
const EX = EXP as unknown as Record<string, [string, string]>
const NUM = ['①', '②', '③', '④']
const SUBJECTS = ['医療概論', '衛生・公衆衛生', '関係法規', '解剖学', '生理学', '病理学概論', '臨床医学', '東洋医学概論', '経絡経穴概論', '東洋医学臨床論']
export const subjOfNo = (n: number): string =>
  SUBJECTS[n <= 4 ? 0 : n <= 10 ? 1 : n <= 14 ? 2 : n <= 23 ? 3 : n <= 32 ? 4 : n <= 38 ? 5 : n <= 90 ? 6 : n <= 108 ? 7 : n <= 126 ? 8 : 9]
const NEG = /(誤っ|誤り|正しくない|でないもの|でないのは|ではないもの|ではないのは|含まれないもの|含まれないのは|ないものはどれ|ないのはどれ)/
const norm = (t: string) => t.replace(/\s/g, '')

export const hasExp = (no: number) => !!EX[no]

export function applyExp(qs: R7Q[]): R7Q[] {
  return qs.map((q) => {
    const e = EX[q.no]
    return e ? { ...q, hint: e[0], note: e[1] } : q
  })
}

export function applyHelp(all: R7Q[]): R7Q[] {
  const pos = new Map<string, { n: number; no: number; stem: string }>()
  for (const q of all) {
    if (NEG.test(q.q)) continue
    const k = norm(q.choices[q.answer])
    const cur = pos.get(k)
    if (cur) cur.n++
    else pos.set(k, { n: 1, no: q.no, stem: q.q.replace(/\n/g, ' ') })
  }
  return all.map((q) => {
    const e = EX[q.no]
    if (e) return { ...q, hint: e[0], note: e[1] }
    const subj = subjOfNo(q.no % 1000)
    const neg = NEG.test(q.q)
    const own = pos.get(norm(q.choices[q.answer]))
    let hint = `【${subj}】`
    hint += !neg && own && own.n >= 2 ? `この正解の内容は国試で${own.n}回出題されている頻出事項です。` : '同じ分野の内容を、シンプルテキストで確認できます。'
    const lines: string[] = []
    if (neg) lines.push('「誤っているもの」を選ぶ問題。選ばなかった3つは正しい内容なので、まとめて覚えましょう。')
    else
      q.choices.forEach((c, i) => {
        if (i === q.answer) return
        const o = pos.get(norm(c))
        if (o && o.no !== q.no) lines.push(`${NUM[i]}「${c.length > 24 ? c.slice(0, 24) + '…' : c}」は、別の問題(${o.stem.slice(0, 26)}…)では正解になる内容です。今回の問いには当てはまりません。`)
      })
    if (!lines.length) lines.push('この問題の詳しい解説は順次追加します。シンプルテキストで関連内容を確認できます。')
    return { ...q, hint, note: lines.join('\n') }
  })
}
