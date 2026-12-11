import { useState } from 'react'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import { CATEGORIES } from '../data/questions'
import { KQS, TRAP_TYPES, type KQ } from '../data/kouryaku'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import { logAnswer } from '../lib/studylog'
import { Gloss } from '../lib/Gloss'
import { MapPoints } from '../lib/MapPoints'
import { refByTrap } from '../lib/mapref'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>
const NUM = ['①', '②', '③', '④']

// 村上先生の「言い回しひっかけ」攻略問題
export default function Kouryaku({ store, onBack, ids }: { store: Store; onBack: () => void; ids?: number[] }) {
  const { save, update } = store
  const subset = ids ? KQS.filter((x) => ids.includes(x.id)) : null // 構造マップから開いたときは、その項目の問題だけ
  const [list, setList] = useState<KQ[] | null>(() => (subset ? shuffle(subset) : null))
  const [idx, setIdx] = useState(0)
  const [ans, setAns] = useState<number | null>(null)
  const [okN, setOkN] = useState(0)
  const [miss, setMiss] = useState<KQ[]>([])
  const [hint, setHint] = useState(false)

  const start = (l: KQ[]) => {
    setList(shuffle(l))
    setIdx(0)
    setAns(null)
    setOkN(0)
    setMiss([])
  }

  if (!list)
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pb-2 safe-top">
          <div className="flex items-center gap-2">
            <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
              <ChevronLeft size={20} />
            </button>
            <div>
              <h1 className="text-lg font-black leading-tight">🎯 村上先生の攻略問題</h1>
              <div className="text-[11px] text-rose-300">言い回しのひっかけを見破る練習({KQS.length}問)</div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
          <div className="rounded-2xl border border-rose-300/30 bg-rose-500/10 p-3.5">
            <div className="mb-1.5 text-sm font-black text-rose-300">⚠ 村上先生のひっかけ7パターン</div>
            <div className="space-y-1.5">
              {TRAP_TYPES.map((t) => (
                <div key={t.name} className="text-[13px] leading-relaxed text-slate-100">
                  <b className="text-amber-300">{t.name}</b>:{t.desc}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 text-xs font-bold text-slate-300">範囲をえらぶ</div>
          <div className="mt-1.5 grid gap-2">
            <button onClick={() => start(KQS)} className="card-btn flex items-center justify-between rounded-xl bg-rose-500 p-3.5 text-left font-black text-white">
              <span>全問チャレンジ({KQS.length}問)</span>
              <ArrowRight size={18} />
            </button>
            <button onClick={() => start(shuffle(KQS).slice(0, 10))} className="card-btn flex items-center justify-between rounded-xl bg-amber-400 p-3.5 text-left font-black text-[#2e1f00]">
              <span>ランダム10問</span>
              <ArrowRight size={18} />
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.no} onClick={() => start(KQS.filter((x) => x.cat === c.no))} className="card-btn flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3 text-left">
                <span className="text-2xl">{c.monster}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">第{c.roman}章 {c.short}</span>
                  <span className="block text-[11px] text-slate-300">{KQS.filter((x) => x.cat === c.no).length}問</span>
                </span>
              </button>
            ))}
            <div className="mt-1 text-xs font-bold text-slate-300">ひっかけの種類でえらぶ</div>
            <div className="flex flex-wrap gap-1.5">
              {TRAP_TYPES.map((t) => (
                <button key={t.name} onClick={() => start(KQS.filter((x) => x.trap === t.name))} className="card-btn rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">
                  {t.name}({KQS.filter((x) => x.trap === t.name).length})
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    )

  const q = list[idx]
  if (!q)
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="anim-pop text-6xl">🎯</div>
        <h2 className="mt-3 text-xl font-black">攻略おわり!</h2>
        <div className="mt-3 text-5xl font-black">
          {okN}
          <span className="text-xl text-slate-300"> / {list.length}</span>
        </div>
        {miss.length > 0 && (
          <p className="mt-3 text-sm text-slate-300">ひっかかった種類:{[...new Set(miss.map((m) => m.trap))].join('・')}</p>
        )}
        <div className="mt-8 grid w-full max-w-xs gap-2.5">
          {miss.length > 0 && (
            <button onClick={() => start(miss)} className="card-btn rounded-2xl bg-amber-400 py-3.5 font-black text-[#2e1f00]">
              ひっかかった問題だけ もう一度
            </button>
          )}
          <button onClick={() => (subset ? start(subset) : setList(null))} className="card-btn rounded-2xl bg-rose-500 py-3.5 font-black text-white">
            {subset ? 'この項目をもう一度' : '範囲をえらびなおす'}
          </button>
          <button onClick={onBack} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
            {subset ? '構造マップへ' : 'ホームへ'}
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
    else setMiss((m) => [...m, q])
    logAnswer(q.cat, ok)
    update((s) => ({ ...s, xp: s.xp + (ok ? 10 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  const next = () => {
    setAns(null)
    setHint(false)
    setIdx(idx + 1)
  }
  const meta = CATEGORIES[q.cat - 1]

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="中断" onClick={() => (subset ? onBack() : setList(null))} className="card-btn rounded-lg bg-white/10 p-1.5">
            <ChevronLeft size={18} />
          </button>
          <div className="flex-1 text-xs font-bold text-rose-300">攻略問題 {idx + 1}/{list.length}</div>
          <div className="text-xs font-bold text-emerald-300">正解 {okN}</div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="h-full bg-rose-400" style={{ width: `${(idx / list.length) * 100}%` }} />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2 flex gap-1.5">
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">第{meta.roman}章</span>
          {answered && <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-black">ひっかけ:{q.trap}</span>}
          {q.virt && <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-bold text-slate-200">仮想問題</span>}
        </div>
        <div className="anim-slide rounded-2xl border border-white/15 bg-white/5 p-4" key={idx}>
          <p className="text-[17px] font-bold leading-relaxed"><Gloss text={q.q} /></p>
        </div>
        {!answered && (
          <div className="mt-3">
            <button onClick={() => setHint((v) => !v)} className={`card-btn flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold ${hint ? 'border-amber-300 bg-amber-300/20 text-amber-200' : 'border-white/20 bg-white/5'}`}>
              💡 ヒント
            </button>
            {hint && (
              <div className="anim-slide mt-2 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-[14px] leading-relaxed">
                <span className="font-black text-amber-300">💡 この問題のひっかけは「{q.trap}」</span>
                <div className="mt-1">{TRAP_TYPES.find((t) => t.name === q.trap)?.desc}</div>
                <div className="mt-1 text-[13px] text-slate-300">問題文に〇や下線をつけてから、選択肢を1つずつ「正しい / 誤り」で判定する。</div>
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
              {correct ? '〇 見破った!' : '× ひっかかった…'} <span className="text-base text-slate-200">正解は{NUM[q.answer]}</span>
            </div>
            <div className="rounded-2xl border border-rose-300/40 bg-rose-300/10 p-3.5">
              <div className="text-xs font-black text-rose-300">⚠ ひっかけの見破り方</div>
              <p className="text-[14px] leading-relaxed">{q.point}</p>
              <div className="mt-2.5 text-xs font-black text-amber-300">📖 正しい知識</div>
              <p className="text-[14px] leading-relaxed"><Gloss text={q.explain} /></p>
            </div>
            <MapPoints r={refByTrap(q.id)} />
            <button onClick={next} className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 py-3.5 font-black text-white">
              {idx + 1 < list.length ? '次へ' : '結果を見る'} <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
