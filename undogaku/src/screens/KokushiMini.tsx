import { useEffect, useState } from 'react'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import type { useSave } from '../lib/store'
import { Gloss } from '../lib/Gloss'
import { Lightbulb } from 'lucide-react'
import { MapHint, MapPoints } from '../lib/MapPoints'
import { refByKq } from '../lib/mapref'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>
type Raw = [number, number, string, string[], number]
type KQ = { no: number; label: string; q: string; choices: string[]; answer: number }
const NUM = ['①', '②', '③', '④', '⑤']

// 構造マップの項目に対応する、はり師・きゅう師国家試験の過去問(本物)を解く
export default function KokushiMini({ store, ids, title, onBack }: { store: Store; ids: number[]; title: string; onBack: () => void }) {
  const { save, update } = store
  const [list, setList] = useState<KQ[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [ans, setAns] = useState<number | null>(null)
  const [okN, setOkN] = useState(0)
  const [hint, setHint] = useState(false)

  useEffect(() => {
    import('../../../pathology/src/data/kokushi.json').then((m) => {
      const all = (m.default as Raw[]).map(([e, n, q, c, a]) => ({ no: e * 1000 + n, label: `第${e}回 問${n}`, q, choices: c, answer: a }))
      setList(ids.map((id) => all.find((x) => x.no === id)).filter((x): x is KQ => !!x))
    })
  }, [ids])

  if (!list) return <div className="flex h-full items-center justify-center text-sm text-slate-300">国家試験の問題を読み込み中…</div>

  const q = list[idx]
  if (!q)
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="anim-pop text-6xl">🏛</div>
        <h2 className="mt-3 text-xl font-black">国家試験 おわり!</h2>
        <div className="mt-3 text-5xl font-black">
          {okN}
          <span className="text-xl text-slate-300"> / {list.length}</span>
        </div>
        <div className="mt-8 grid w-full max-w-xs gap-2.5">
          <button onClick={() => { setIdx(0); setAns(null); setHint(false); setOkN(0) }} className="card-btn rounded-2xl bg-sky-500 py-3.5 font-black text-[#04202e]">
            もう一度
          </button>
          <button onClick={onBack} className="card-btn rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
            テキストの位置へ戻る
          </button>
        </div>
      </div>
    )

  const answered = ans !== null
  const correct = answered && ans === q.answer
  const pick = (i: number) => {
    if (answered) return
    setAns(i)
    const ok = i === q.answer
    if (ok) setOkN((n) => n + 1)
    update((s) => ({ ...s, xp: s.xp + (ok ? 10 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  // 事例問題の【「…」】を問題文と分けて読みやすくする
  const m = q.q.match(/^【(.*)】([\s\S]*)$/)

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="テキストの位置へ戻る" onClick={onBack} className="card-btn rounded-lg bg-white/10 p-1.5">
            <ChevronLeft size={18} />
          </button>
          <div className="min-w-0 flex-1 truncate text-xs font-bold text-sky-300">🏛 {title} {idx + 1}/{list.length}</div>
          <div className="text-xs font-bold text-emerald-300">正解 {okN}</div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="h-full bg-sky-400" style={{ width: `${(idx / list.length) * 100}%` }} />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2">
          <span className="rounded-md bg-sky-700 px-2 py-0.5 text-[11px] font-black">はり師・きゅう師国試 {q.label}</span>
        </div>
        <div className="anim-slide rounded-2xl border border-white/15 bg-white/5 p-4" key={idx}>
          {m && <p className="mb-2 rounded-lg bg-black/25 p-2.5 text-[13px] leading-relaxed text-slate-200">{m[1]}</p>}
          <p className="text-[17px] font-bold leading-relaxed"><Gloss text={m ? m[2] : q.q} /></p>
        </div>
        {!answered && (
          <div className="mt-3">
            <button onClick={() => setHint((v) => !v)} className={`card-btn flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold ${hint ? 'border-amber-300 bg-amber-300/20 text-amber-200' : 'border-white/20 bg-white/5'}`}>
              <Lightbulb size={16} /> ヒント
            </button>
            {hint && (
              <div className="anim-slide mt-2 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-[14px] leading-relaxed">
                <span className="font-black text-amber-300">💡 ヒント</span>
                {refByKq(q.no) ? <MapHint r={refByKq(q.no)} /> : <div className="mt-1">{title}</div>}
              </div>
            )}
          </div>
        )}
        <div className="mt-3 grid gap-2">
          {q.choices.map((c, i) => {
            let cls = 'border-white/15 bg-white/5'
            if (answered) cls = i === q.answer ? 'border-emerald-400 bg-emerald-500/30 anim-glow' : ans === i ? 'border-red-400 bg-red-500/30' : 'border-white/10 opacity-50'
            return (
              <button key={i} onClick={() => pick(i)} disabled={answered} className={`card-btn flex items-start gap-2 rounded-xl border-2 p-3 text-left text-[15px] font-bold leading-snug ${cls}`}>
                <span className="shrink-0">{NUM[i]}</span>
                <span>{c}</span>
              </button>
            )
          })}
        </div>
        {answered && (
          <div className="anim-slide mt-4">
            <div className={`mb-2 text-2xl font-black ${correct ? 'text-emerald-300' : 'text-red-300'}`}>
              {correct ? '〇 正解!' : '× ざんねん…'} <span className="text-base text-slate-200">正解は{NUM[q.answer]} {q.choices[q.answer]}</span>
            </div>
            <MapPoints r={refByKq(q.no)} />
            <button onClick={() => { setAns(null); setHint(false); setIdx(idx + 1) }} className="card-btn mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 font-black text-[#04202e]">
              {idx + 1 < list.length ? '次へ' : '結果を見る'} <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
