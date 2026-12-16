import type { R7Q } from './original'
import { applyExp } from './kokushiHelp'

// ミス4問(日和見感染・肺うっ血・吐血・浮腫)と同じテーマの、本物の国家試験問題(第29〜34回 はり師・きゅう師)
const STRONG = ['日和見', '院内感染', 'うっ血', '左心不全', '吐血', '喀血', '下血', '血尿', '浮腫', 'アルブミン', '脱水', 'ショック']
const PATH = ['梗塞', '血栓', '塞栓']
const PATH_SUB = /出血性|赤色|白色|貧血性|深部静脈|側副|塞栓/

// テーマ違いで拾ってしまった問題を除外
const EXCL = new Set([29042, 31030, 31028, 29084, 33065, 32054, 31057, 32078, 30063])

export async function loadTheme(): Promise<R7Q[]> {
  const m = await import('./kokushi.json')
  return applyExp((m.default as [number, number, string, string[], number][])
    .filter(([e, n, q, c]) => {
      if (n > 90 || EXCL.has(e * 1000 + n)) return false
      const t = q + c.join('')
      return STRONG.some((k) => t.includes(k)) || (PATH.some((k) => t.includes(k)) && (n >= 33 && n <= 38 || PATH_SUB.test(t)))
    })
    .map(([e, n, q, c, a]) => ({ no: e * 1000 + n, q, choices: c, answer: a, label: `第${e}回 問${n}` })))
}
