import { useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Eye, FileText, Shuffle, X } from 'lucide-react'
import { CATEGORIES } from '../data/questions'
import { ORIG60, R7, type OrigQ, type R7Q } from '../data/original'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import { Gloss } from '../lib/Gloss'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>
type Phase =
  | { name: 'menu' }
  | { name: 'p60'; list: OrigQ[] }
  | { name: 'r7'; list: R7Q[] }
  | { name: 'done'; title: string; ok: number; total: number }

const NUM = ['①', '②', '③', '④']

export default function Original({ store, onBack }: { store: Store; onBack: () => void }) {
  const [phase, setPhase] = useState<Phase>({ name: 'menu' })
  if (phase.name === 'menu')
    return <Menu onBack={onBack} onP60={(list) => setPhase({ name: 'p60', list })} onR7={(list) => setPhase({ name: 'r7', list })} />
  if (phase.name === 'p60')
    return <Player60 key="p60" list={phase.list} store={store} onExit={() => setPhase({ name: 'menu' })} onDone={(ok, total) => setPhase({ name: 'done', title: '確認練習問題(原文)', ok, total })} />
  if (phase.name === 'r7')
    return <PlayerR7 key="r7" list={phase.list} store={store} onExit={() => setPhase({ name: 'menu' })} onDone={(ok, total) => setPhase({ name: 'done', title: '令和7年度 中間テスト', ok, total })} />
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
      <div className="anim-pop text-6xl">🎉</div>
      <h2 className="mt-3 text-xl font-black">{phase.title} 終了!</h2>
      <div className="mt-3 text-5xl font-black">
        {phase.ok}
        <span className="text-xl text-slate-300"> / {phase.total}</span>
      </div>
      <div className="mt-8 grid w-full max-w-xs gap-2.5">
        <button onClick={() => setPhase({ name: 'menu' })} className="card-btn rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
          原文問題集のメニューへ
        </button>
        <button onClick={onBack} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
          ホームへ
        </button>
      </div>
    </div>
  )
}

function Menu({ onBack, onP60, onR7 }: { onBack: () => void; onP60: (l: OrigQ[]) => void; onR7: (l: R7Q[]) => void }) {
  const [cat, setCat] = useState(0)
  const [rand, setRand] = useState(false)
  const base = ORIG60.filter((q) => !cat || q.cat === cat)
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-black leading-tight">原文問題集</h1>
            <div className="text-[11px] text-emerald-300">先生の問題文そのまま・省略なし</div>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
        <button
          onClick={() => setRand(!rand)}
          className={`card-btn mb-3 flex w-full items-center justify-between rounded-xl border p-3 text-sm font-bold ${rand ? 'border-emerald-400 bg-emerald-500/15' : 'border-white/15 bg-white/5'}`}
        >
          <span className="flex items-center gap-2">
            <Shuffle size={16} /> 出題順
          </span>
          <span>{rand ? 'シャッフル' : '番号順'}</span>
        </button>

        <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-emerald-300" />
            <div className="font-black">確認練習問題 全60問(記述式)</div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            先生の原文のまま出題。頭の中で答えてから「答えを見る」→ 解答と解説で確認 → 言えたか〇×を自己採点。〇×はマスター率にも反映されます。
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
            <Chip on={cat === 0} onClick={() => setCat(0)}>
              全章
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c.no} on={cat === c.no} onClick={() => setCat(c.no)}>
                {c.roman}
              </Chip>
            ))}
          </div>
          <button
            onClick={() => onP60(rand ? shuffle(base) : base)}
            className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-black text-[#04231a]"
          >
            {base.length}問を始める <ArrowRight size={18} />
          </button>
        </div>

        <div className="mt-3 rounded-2xl border border-white/15 bg-white/5 p-3.5">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-sky-300" />
            <div className="font-black">令和7年度 中間テスト(4択)</div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">2025年12月4日実施。問1〜20を収録(問21〜25は原文が未提供のため未収録)。</p>
          <button
            onClick={() => onR7(rand ? shuffle(R7) : R7)}
            className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-3 font-black text-[#04202e]"
          >
            {R7.length}問を始める <ArrowRight size={18} />
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">文中の青い下線の用語は、タップすると解説が出ます。</p>
      </div>
    </div>
  )
}

function Header({ title, idx, total, onExit }: { title: string; idx: number; total: number; onExit: () => void }) {
  return (
    <div className="px-4 pb-2 safe-top">
      <div className="flex items-center gap-2">
        <button aria-label="中断" onClick={onExit} className="card-btn rounded-lg bg-white/10 p-1.5">
          <ChevronLeft size={18} />
        </button>
        <div className="min-w-0 flex-1 truncate text-xs font-bold text-emerald-300">{title}</div>
        <div className="text-xs font-bold tabular-nums">
          {idx + 1}/{total}
        </div>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
        <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 transition-all" style={{ width: `${(idx / total) * 100}%` }} />
      </div>
    </div>
  )
}

function Player60({ list, store, onExit, onDone }: { list: OrigQ[]; store: Store; onExit: () => void; onDone: (ok: number, total: number) => void }) {
  const { save, record } = store
  const [idx, setIdx] = useState(0)
  const [shown, setShown] = useState(false)
  const [okCount, setOk] = useState(0)
  const q = list[idx]
  const meta = CATEGORIES[q.cat - 1]

  const grade = (ok: boolean) => {
    record(q.id, ok, ok ? 8 : 0, 0)
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
    const nok = okCount + (ok ? 1 : 0)
    if (idx + 1 >= list.length) return onDone(nok, list.length)
    setOk(nok)
    setIdx(idx + 1)
    setShown(false)
  }

  return (
    <div className="flex h-full flex-col">
      <Header title={`確認練習問題(原文)`} idx={idx} total={list.length} onExit={onExit} />
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2 flex items-center gap-1.5">
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">Q{String(q.id).padStart(2, '0')}</span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px]">
            {meta.roman}. {meta.short}
          </span>
        </div>
        <p className="anim-slide rounded-2xl border border-white/15 bg-white/5 p-4 text-[17px] font-bold leading-[1.9]" key={q.id}>
          <Gloss text={q.q} />
        </p>

        {shown ? (
          <div className="anim-slide mt-4 space-y-3">
            <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-3.5">
              <div className="text-[11px] font-black text-emerald-300">解答</div>
              <div className="mt-0.5 text-[17px] font-black leading-relaxed">
                <Gloss text={q.a} />
              </div>
            </div>
            <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-3.5">
              <div className="text-[11px] font-black text-amber-300">解説</div>
              <p className="mt-0.5 text-[14px] leading-[1.85]">
                <Gloss text={q.e} />
              </p>
            </div>
          </div>
        ) : (
          <button onClick={() => setShown(true)} className="card-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-red-600 py-4 text-lg font-black">
            <Eye size={20} /> 答えを見る
          </button>
        )}
      </div>

      {shown && (
        <div className="grid grid-cols-2 gap-2.5 px-4 pt-2 safe-bottom">
          <button onClick={() => grade(false)} className="card-btn flex items-center justify-center gap-1.5 rounded-2xl bg-rose-700 py-4 text-lg font-black">
            <X size={20} /> まだ
          </button>
          <button onClick={() => grade(true)} className="card-btn flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 py-4 text-lg font-black text-[#04231a]">
            <Check size={20} /> 言えた
          </button>
        </div>
      )}
    </div>
  )
}

function PlayerR7({ list, store, onExit, onDone }: { list: R7Q[]; store: Store; onExit: () => void; onDone: (ok: number, total: number) => void }) {
  const { save, update } = store
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [okCount, setOk] = useState(0)
  const q = list[idx]
  const answered = picked !== null
  const correct = answered && picked === q.answer

  const pick = (i: number) => {
    if (answered) return
    setPicked(i)
    const ok = i === q.answer
    if (ok) setOk((n) => n + 1)
    update((s) => ({ ...s, xp: s.xp + (ok ? 10 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  const next = () => {
    if (idx + 1 >= list.length) return onDone(okCount, list.length)
    setIdx(idx + 1)
    setPicked(null)
  }

  return (
    <div className="flex h-full flex-col">
      <Header title="令和7年度 中間テスト(原文)" idx={idx} total={list.length} onExit={onExit} />
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2">
          <span className="rounded-md bg-sky-600 px-2 py-0.5 text-[11px] font-black">問題{q.no}</span>
        </div>
        <p className="anim-slide mb-4 rounded-2xl border border-white/15 bg-white/5 p-4 text-[17px] font-bold leading-[1.9]" key={q.no}>
          <Gloss text={q.q} />
        </p>
        <div className="grid gap-2.5">
          {q.choices.map((c, i) => {
            let cls = 'border-white/20 bg-white/5'
            if (answered) {
              if (i === q.answer) cls = 'border-emerald-400 bg-emerald-500/25 anim-glow'
              else if (i === picked) cls = 'border-red-400 bg-red-500/25'
              else cls = 'border-white/10 opacity-60'
            }
            return (
              <button key={i} onClick={() => pick(i)} disabled={answered} className={`card-btn flex min-h-[3.6rem] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] font-semibold leading-snug ${cls}`}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/35 text-sm font-black">{NUM[i]}</span>
                <span className="flex-1">{c}</span>
              </button>
            )
          })}
        </div>
        {answered && (
          <div className="anim-slide mt-4">
            <div className={`mb-2 text-2xl font-black ${correct ? 'text-emerald-300' : 'text-red-300'}`}>{correct ? '〇 正解!' : '× ざんねん…'}</div>
            <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-3.5 text-[14px] leading-[1.85]">
              <div className="font-bold">
                正解:{NUM[q.answer]} <Gloss text={q.choices[q.answer]} />
              </div>
              {q.note && (
                <div className="mt-1">
                  <Gloss text={q.note} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="px-4 pt-2 safe-bottom">
        <button
          onClick={next}
          disabled={!answered}
          className={`card-btn flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-black ${answered ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-[#04231a]' : 'bg-white/10 text-white/30'}`}
        >
          {idx + 1 >= list.length ? '結果を見る' : '次へ'} <ArrowRight size={20} />
        </button>
      </div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`card-btn rounded-full px-3.5 py-1.5 ${on ? 'bg-emerald-500 text-[#04231a]' : 'bg-white/10'}`}>
      {children}
    </button>
  )
}
