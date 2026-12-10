import { useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, Circle, X } from 'lucide-react'
import { CATEGORIES, QUESTIONS } from '../data/questions'
import { helpOf } from '../data/helps'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import { logAnswer } from '../lib/studylog'
import { Gloss } from '../lib/Gloss'
import MyNote from '../lib/MyNote'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>
type Item = { id: number; cat: number; stem: string; claim: string; truth: boolean; round: 1 | 2 | 3; right: string }

// 1つの問題を、言い方を変えて3回(○か×で)聞く。間をあけて出すので記憶に残りやすい。
function build(ids: number[]): Item[] {
  const rounds: Item[][] = [[], [], []]
  for (const id of ids) {
    const q = QUESTIONS.find((x) => x.id === id)!
    const right = q.choices[q.answer]
    const wrongs = shuffle(q.choices.filter((_, i) => i !== q.answer))
    const simple = helpOf(id).simple || q.q
    const t1 = Math.random() < 0.5
    const mk = (round: 1 | 2 | 3, stem: string, truth: boolean, w: number): Item => ({ id, cat: q.cat, stem, truth, round, right, claim: truth ? right : wrongs[w] })
    rounds[0].push(mk(1, simple, t1, 0))
    rounds[1].push(mk(2, q.q, !t1, 1))
    rounds[2].push(mk(3, simple, Math.random() < 0.5, 2))
  }
  return rounds.flatMap((r) => shuffle(r))
}

export default function Basics({ store, onBack }: { store: Store; onBack: () => void }) {
  const { save, update } = store
  const [items, setItems] = useState<Item[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [ans, setAns] = useState<boolean | null>(null)
  const [okN, setOkN] = useState(0)
  const [miss, setMiss] = useState<number[]>([])

  const start = (ids: number[]) => {
    setItems(build(ids))
    setIdx(0)
    setAns(null)
    setOkN(0)
    setMiss([])
  }

  const it = items?.[idx]
  const q = useMemo(() => (it ? QUESTIONS.find((x) => x.id === it.id)! : null), [it])

  if (!items)
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pb-2 safe-top">
          <div className="flex items-center gap-2">
            <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
              <ChevronLeft size={20} />
            </button>
            <div>
              <h1 className="text-lg font-black leading-tight">🌱 はじめの一歩(超基礎コース)</h1>
              <div className="text-[11px] text-emerald-300">○×で一問一答。同じ内容を、言い方を変えて3回聞きます</div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5 text-[13px] leading-relaxed text-slate-200">
            <b className="text-emerald-300">やり方</b>
            <br />① 「問い」と「答え」が出ます。その答えが合っていれば○、違えば×。
            <br />② 同じポイントが、やさしい言い方 → 原文の言い方 → もう一度、と間をあけて出ます。
            <br />③ 答えるたびに、正しい答えと説明が出ます。
          </div>
          <div className="mt-3 text-xs font-bold text-slate-300">範囲をえらぶ</div>
          <div className="mt-1.5 grid gap-2">
            <button onClick={() => start(shuffle(QUESTIONS.map((x) => x.id)).slice(0, 10))} className="card-btn flex items-center justify-between rounded-xl bg-emerald-500 p-3.5 text-left font-black text-[#04231a]">
              <span>ランダム10問(30項目)</span>
              <ArrowRight size={18} />
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.no} onClick={() => start(QUESTIONS.filter((x) => x.cat === c.no).map((x) => x.id))} className="card-btn flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3 text-left">
                <span className="text-2xl">{c.monster}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">第{c.roman}章 {c.short}</span>
                  <span className="block text-[11px] text-slate-300">{QUESTIONS.filter((x) => x.cat === c.no).length}問 × 3回 = {QUESTIONS.filter((x) => x.cat === c.no).length * 3}項目</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )

  if (idx >= items.length || !it || !q)
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="anim-pop text-6xl">🌱</div>
        <h2 className="mt-3 text-xl font-black">1セット終了!</h2>
        <div className="mt-3 text-5xl font-black">
          {okN}
          <span className="text-xl text-slate-300"> / {items.length}</span>
        </div>
        {miss.length > 0 && <p className="mt-3 text-sm text-slate-300">まちがえたポイント:{[...new Set(miss)].map((i) => `問${i}`).join('・')}</p>}
        <div className="mt-8 grid w-full max-w-xs gap-2.5">
          {miss.length > 0 && (
            <button onClick={() => start([...new Set(miss)])} className="card-btn rounded-2xl bg-amber-400 py-3.5 font-black text-[#2e1f00]">
              まちがえたところだけ もう一度
            </button>
          )}
          <button onClick={() => setItems(null)} className="card-btn rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
            範囲をえらびなおす
          </button>
          <button onClick={onBack} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
            ホームへ
          </button>
        </div>
      </div>
    )

  const answered = ans !== null
  const correct = answered && ans === it.truth
  const pick = (v: boolean) => {
    if (answered) return
    setAns(v)
    const ok = v === it.truth
    if (ok) setOkN((n) => n + 1)
    else setMiss((m) => [...m, it.id])
    logAnswer(it.cat, ok)
    update((s) => ({ ...s, xp: s.xp + (ok ? 5 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  const next = () => {
    setAns(null)
    setIdx(idx + 1)
  }
  const h = helpOf(it.id)
  const label = it.round === 1 ? '1回目' : it.round === 2 ? '2回目:原文の言い方で' : '3回目:もう一度'

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="中断" onClick={() => setItems(null)} className="card-btn rounded-lg bg-white/10 p-1.5">
            <ChevronLeft size={18} />
          </button>
          <div className="flex-1 text-xs font-bold text-emerald-300">はじめの一歩 {idx + 1}/{items.length}</div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="h-full bg-emerald-400" style={{ width: `${(idx / items.length) * 100}%` }} />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2 flex gap-1.5">
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">問{String(it.id).padStart(2, '0')}</span>
          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-black">{label}</span>
        </div>
        <div className="anim-slide rounded-2xl border border-white/15 bg-white/5 p-4" key={idx}>
          <div className="text-[11px] font-bold text-slate-400">問い</div>
          <p className="text-[17px] font-bold leading-relaxed"><Gloss text={it.stem} /></p>
          <div className="mt-3 text-[11px] font-bold text-slate-400">答え(これで合ってる?)</div>
          <p className="rounded-xl bg-black/30 p-3 text-[17px] font-black leading-relaxed text-sky-200">{it.claim}</p>
        </div>
        <div className="mt-3">
          <MyNote subject="pathology" qid={it.id} title={`問${it.id} ${q.q}`} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[true, false].map((v) => {
            let cls = v ? 'border-emerald-400/60 bg-emerald-500/15' : 'border-red-400/60 bg-red-500/15'
            if (answered) cls = v === it.truth ? 'border-emerald-400 bg-emerald-500/30 anim-glow' : ans === v ? 'border-red-400 bg-red-500/30' : 'border-white/10 opacity-50'
            return (
              <button key={String(v)} onClick={() => pick(v)} disabled={answered} className={`card-btn flex h-20 items-center justify-center rounded-2xl border-2 text-4xl font-black ${cls}`}>
                {v ? <Circle size={38} strokeWidth={4} /> : <X size={42} strokeWidth={4} />}
              </button>
            )
          })}
        </div>
        {answered && (
          <div className="anim-slide mt-4">
            <div className={`mb-2 text-2xl font-black ${correct ? 'text-emerald-300' : 'text-red-300'}`}>
              {correct ? '〇 正解!' : '× ざんねん…'} <span className="text-base text-slate-200">この答えは{it.truth ? '○(正しい)' : '×(まちがい)'}</span>
            </div>
            <div className="rounded-2xl border border-emerald-300/40 bg-emerald-300/10 p-3.5">
              <div className="text-sm font-bold">正しい答え:{it.right}</div>
              <div className="mt-2 text-xs font-black text-emerald-300">🌱 ひとことで言うと</div>
              <p className="text-[14px] leading-relaxed">{h.hint}</p>
              <div className="mt-2.5 text-xs font-black text-amber-300">📖 くわしく</div>
              <p className="text-[14px] leading-relaxed"><Gloss text={q.explain} /></p>
              {h.trend && (
                <>
                  <div className="mt-2.5 text-xs font-black text-rose-300">⚠ 試験でのひっかけ</div>
                  <p className="text-[14px] leading-relaxed">{h.trend}</p>
                </>
              )}
            </div>
            <button onClick={next} className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
              {idx + 1 < items.length ? '次へ' : '結果を見る'} <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
