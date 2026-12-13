import { useState } from 'react'
import { ArrowRight, ChevronLeft, Lightbulb } from 'lucide-react'
import { CATEGORIES } from '../data/questions'
import { HINTS, KAKOMON, KAKOMON_FULL, KAKOMON_TITLE, MAP_OF, type PQ } from '../data/kakomon'
import { MapHint, MapPoints } from '../lib/MapPoints'
import { refByTitle } from '../lib/mapref'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import { logAnswer } from '../lib/studylog'
import { Gloss } from '../lib/Gloss'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>
const NUM = ['①', '②', '③', '④']
const MISS_KEY = 'rinsho-kakomon-miss-v1' // まちがえた問題番号(次に正解したら外す)
const BEST_KEY = 'rinsho-kakomon-best-v1' // 本番形式(全35問)の最高点

const loadMiss = (): number[] => {
  try { return JSON.parse(localStorage.getItem(MISS_KEY) || '[]') } catch { return [] }
}
const loadBest = (): number | null => {
  const v = localStorage.getItem(BEST_KEY)
  return v === null ? null : Number(v)
}

// 村上先生の過去問(実際に出た定期試験を、そのままの順番・配点で解く)
export default function Kakomon({ store, onBack, nos }: { store: Store; onBack: () => void; nos?: number[] }) {
  const subset = nos ? KAKOMON.filter((x) => nos.includes(x.no)) : null // ポイント集から開いたときは、その問題だけ
  const { save, update } = store
  const [list, setList] = useState<PQ[] | null>(subset)
  const [full, setFull] = useState(false) // 本番形式(全問・問題番号順)か
  const [idx, setIdx] = useState(0)
  const [ans, setAns] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [okN, setOkN] = useState(0)
  const [miss, setMiss] = useState<PQ[]>([])
  const [savedMiss, setSavedMiss] = useState<number[]>(loadMiss)
  const [best, setBest] = useState<number | null>(loadBest)
  const [hint, setHint] = useState(false)

  const start = (l: PQ[], isFull = false) => {
    setFull(isFull)
    setList(isFull ? l : shuffle(l))
    setIdx(0)
    setAns(null)
    setHint(false)
    setScore(0)
    setOkN(0)
    setMiss([])
  }

  const missQs = KAKOMON.filter((x) => savedMiss.includes(x.no))

  if (!list)
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pb-2 safe-top">
          <div className="flex items-center gap-2">
            <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
              <ChevronLeft size={20} />
            </button>
            <div>
              <h1 className="text-lg font-black leading-tight">📝 追加過去問(村上先生)</h1>
              <div className="text-[11px] text-sky-300">{KAKOMON_TITLE}・全{KAKOMON.length}問・{KAKOMON_FULL}点満点</div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
          <div className="rounded-2xl border border-sky-300/30 bg-sky-500/10 p-3.5 text-[13px] leading-relaxed text-slate-100">
            実際に出た定期試験です。<b className="text-amber-300">問9・11・20・23・32は2点</b>、ほかは3点。
            本番形式なら、問題用紙と同じ順番で解いて100点満点で採点します。
            {best !== null && <div className="mt-1.5 font-black text-emerald-300">🏆 本番形式の最高点:{best}点</div>}
          </div>
          <div className="mt-3 grid gap-2">
            <button onClick={() => start(KAKOMON, true)} className="card-btn flex items-center justify-between rounded-xl bg-sky-500 p-3.5 text-left font-black text-white">
              <span>本番形式で解く(全{KAKOMON.length}問・100点満点)</span>
              <ArrowRight size={18} />
            </button>
            <button onClick={() => start(KAKOMON)} className="card-btn flex items-center justify-between rounded-xl bg-amber-400 p-3.5 text-left font-black text-[#2e1f00]">
              <span>シャッフルして全問</span>
              <ArrowRight size={18} />
            </button>
            <button onClick={() => start(missQs)} disabled={missQs.length === 0} className="card-btn flex items-center justify-between rounded-xl bg-rose-500 p-3.5 text-left font-black text-white disabled:opacity-40">
              <span>{missQs.length ? `まちがえた問題だけ(${missQs.length}問)` : 'まちがえた問題はまだありません'}</span>
              <ArrowRight size={18} />
            </button>
            <div className="mt-1 text-xs font-bold text-slate-300">章でえらぶ</div>
            {CATEGORIES.map((c) => (
              <button key={c.no} onClick={() => start(KAKOMON.filter((x) => x.cat === c.no))} className="card-btn flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3 text-left">
                <span className="text-2xl">{c.monster}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">第{c.roman}章 {c.short}</span>
                  <span className="block text-[11px] text-slate-300">{KAKOMON.filter((x) => x.cat === c.no).length}問</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )

  const q = list[idx]
  if (!q) {
    const max = list.reduce((s, x) => s + x.pt, 0)
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="anim-pop text-6xl">{score / max >= 0.6 ? '🎉' : '📝'}</div>
        <h2 className="mt-3 text-xl font-black">{full ? '採点結果' : 'おわり!'}</h2>
        <div className="mt-3 text-5xl font-black">
          {score}
          <span className="text-xl text-slate-300"> / {max}点</span>
        </div>
        <p className="mt-2 text-sm text-slate-300">正解 {okN} / {list.length}問</p>
        {miss.length > 0 && (
          <p className="mt-2 text-sm text-slate-300">まちがえた問題:問{miss.map((m) => m.no).sort((a, b) => a - b).join('・')}</p>
        )}
        <div className="mt-8 grid w-full max-w-xs gap-2.5">
          {miss.length > 0 && (
            <button onClick={() => start(miss)} className="card-btn rounded-2xl bg-amber-400 py-3.5 font-black text-[#2e1f00]">
              まちがえた問題だけ もう一度
            </button>
          )}
          <button onClick={() => (subset ? start(subset) : setList(null))} className="card-btn rounded-2xl bg-sky-500 py-3.5 font-black text-white">
            {subset ? 'もう一度' : 'えらびなおす'}
          </button>
          <button onClick={onBack} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
            {subset ? 'ポイント集へ戻る' : 'ホームへ'}
          </button>
        </div>
      </div>
    )
  }

  const ref = refByTitle(MAP_OF[q.no])
  const answered = ans !== null
  const correct = answered && ans === q.answer
  const pick = (i: number) => {
    if (answered) return
    setAns(i)
    const ok = i === q.answer
    if (ok) {
      setOkN((n) => n + 1)
      setScore((s) => s + q.pt)
    } else setMiss((m) => [...m, q])
    const nextMiss = ok ? savedMiss.filter((n) => n !== q.no) : [...new Set([...savedMiss, q.no])]
    setSavedMiss(nextMiss)
    localStorage.setItem(MISS_KEY, JSON.stringify(nextMiss))
    logAnswer(q.cat, ok)
    update((s) => ({ ...s, xp: s.xp + (ok ? 10 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  const next = () => {
    if (full && idx + 1 >= list.length && (best === null || score > best)) {
      setBest(score)
      localStorage.setItem(BEST_KEY, String(score))
    }
    setAns(null)
    setHint(false)
    setIdx(idx + 1)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="中断" onClick={() => (subset ? onBack() : setList(null))} className="card-btn rounded-lg bg-white/10 p-1.5">
            <ChevronLeft size={18} />
          </button>
          <div className="flex-1 text-xs font-bold text-sky-300">過去問 {idx + 1}/{list.length}</div>
          <div className="text-xs font-bold text-emerald-300">{score}点</div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="h-full bg-sky-400" style={{ width: `${(idx / list.length) * 100}%` }} />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2 flex gap-1.5">
          <span className="rounded-md bg-sky-600 px-2 py-0.5 text-[11px] font-black">問題{q.no}</span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">{q.pt}点</span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">第{CATEGORIES[q.cat - 1].roman}章</span>
        </div>
        <div className="anim-slide rounded-2xl border border-white/15 bg-white/5 p-4" key={idx}>
          <p className="text-[17px] font-bold leading-relaxed"><Gloss text={q.q} /></p>
        </div>
        {!answered && (
          <div className="mt-3">
            <button onClick={() => setHint((v) => !v)} className={`card-btn flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold ${hint ? 'border-amber-300 bg-amber-300/20 text-amber-200' : 'border-white/20 bg-white/5'}`}>
              <Lightbulb size={16} /> ヒント
            </button>
            {hint && (
              <div className="anim-slide mt-2 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-[14px] leading-relaxed">
                <span className="font-black text-amber-300">💡 ヒント</span>
                <div className="mt-1"><Gloss text={HINTS[q.no]} /></div>
                <MapHint r={ref} />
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
              {correct ? `〇 正解!+${q.pt}点` : '× 不正解'} <span className="text-base text-slate-200">正解は{NUM[q.answer]}</span>
            </div>
            <div className="rounded-2xl border border-sky-300/40 bg-sky-300/10 p-3.5">
              <div className="text-xs font-black text-amber-300">📖 解説</div>
              <p className="text-[14px] leading-relaxed"><Gloss text={q.explain} /></p>
            </div>
            <MapPoints r={ref} />
            <button onClick={next} className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 font-black text-white">
              {idx + 1 < list.length ? '次へ' : '結果を見る'} <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
