import { useEffect, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Eye, FileText, Shuffle, SkipForward, X } from 'lucide-react'
import { CATEGORIES } from '../data/questions'
import { ORIG60, R6, R7, KO, type KoQ, type OrigQ, type R7Q } from '../data/original'
import { R8, RV8 } from '../data/r8'
import { loadTheme } from '../data/kokushiTheme'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import OrigList from './OrigList'
import { Gloss } from '../lib/Gloss'
import MyNote from '../lib/MyNote'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>
type Phase =
  | { name: 'menu' }
  | { name: 'list' }
  | { name: 'mlist'; tab: 'ms' | 'ks' | 'r8' }
  | { name: 'p60'; list: OrigQ[] }
  | { name: 'mc'; title: string; list: R7Q[] }
  | { name: 'ko'; list: KoQ[] }
  | { name: 'done'; title: string; ok: number; total: number }

const NUM = ['①', '②', '③', '④', '⑤']

export default function Original({ store, onBack, miss }: { store: Store; onBack: () => void; miss?: boolean }) {
  const [phase, setPhase] = useState<Phase>({ name: 'menu' })
  if (phase.name === 'list') return <OrigList onBack={() => setPhase({ name: 'menu' })} />
  if (phase.name === 'mlist') return <OrigList onBack={() => setPhase({ name: 'menu' })} tab0={phase.tab} tabs={['ms', 'ks', 'r8']} />
  if (phase.name === 'menu')
    return (
      <Menu
        miss={miss}
        onMlist={(tab) => setPhase({ name: 'mlist', tab })}
        onList={() => setPhase({ name: 'list' })}
        onBack={onBack}
        onP60={(list) => setPhase({ name: 'p60', list })}
        onMc={(title, list) => setPhase({ name: 'mc', title, list })}
        onKo={(list) => setPhase({ name: 'ko', list })}
      />
    )
  if (phase.name === 'p60')
    return <Player60 key="p60" list={phase.list} store={store} onExit={() => setPhase({ name: 'menu' })} onDone={(ok, total) => setPhase({ name: 'done', title: '確認練習問題(原文)', ok, total })} />
  if (phase.name === 'mc')
    return <PlayerMC key={phase.title} title={phase.title} list={phase.list} store={store} onExit={() => setPhase({ name: 'menu' })} onDone={(ok, total) => setPhase({ name: 'done', title: phase.title, ok, total })} />
  if (phase.name === 'ko')
    return <PlayerKo key="ko" list={phase.list} store={store} onExit={() => setPhase({ name: 'menu' })} onDone={(ok, total) => setPhase({ name: 'done', title: '小テスト(○×)', ok, total })} />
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

function Menu({ onBack, onList, onP60, onMc, onKo, miss, onMlist }: { miss?: boolean; onMlist: (t: 'ms' | 'ks' | 'r8') => void; onList: () => void; onBack: () => void; onP60: (l: OrigQ[]) => void; onMc: (t: string, l: R7Q[]) => void; onKo: (l: KoQ[]) => void }) {
  const [cat, setCat] = useState(0)
  const [rand, setRand] = useState(false)
  const [kai, setKai] = useState(0)
  const [theme, setTheme] = useState<R7Q[] | null>(null)
  useEffect(() => {
    if (miss) loadTheme().then(setTheme)
  }, [miss])
  const base = ORIG60.filter((q) => !cat || q.cat === cat)
  if (miss) {
    const sets: { t: 'ms' | 'ks' | 'r8'; title: string; sub: string; list: typeof R7; color: string }[] = [
      { t: 'ms', title: '令和8年度 間違えた4問', sub: '問12・15・18・23', list: R8.filter((q) => q.miss !== undefined), color: 'bg-sky-500 text-[#04202e]' },
      { t: 'ks', title: `国試 同じテーマの過去問${theme ? theme.length + '問' : ''}`, sub: '日和見感染・うっ血・吐血・浮腫などを扱った、本物の国家試験問題(第29〜34回)', list: theme ?? [], color: 'bg-sky-500 text-[#04202e]' },
      { t: 'r8', title: '令和8年度 テスト問題 全25問', sub: '令和8年度 中間テスト(2026/12/10)', list: R8, color: 'bg-sky-500 text-[#04202e]' },
    ]
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pb-2 safe-top">
          <div className="flex items-center gap-2">
            <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
              <ChevronLeft size={20} />
            </button>
            <h1 className="text-lg font-black leading-tight">❌ テスト間違え問題</h1>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
          {sets.map((x) => (
            <div key={x.t} className="mb-3 rounded-2xl border border-white/15 bg-white/5 p-3.5">
              <div className="font-black">{x.title}</div>
              <div className="text-[11px] text-slate-300">{x.sub}</div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button disabled={!x.list.length} onClick={() => onMc(x.title, x.list)} className={`card-btn rounded-xl py-3 text-sm font-black ${x.color}`}>
                  普通に出題
                </button>
                <button onClick={() => onMlist(x.t)} className="card-btn rounded-xl bg-red-600 py-3 text-sm font-black">
                  縦スクロール(赤)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }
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
        <button onClick={onList} className="card-btn mb-3 flex w-full items-center justify-between rounded-2xl bg-red-600 p-3.5 text-left font-black">
          <span>📜 縦スクロール一覧(赤シート)<span className="block text-[11px] font-normal text-red-100">原文を全部ズラッと見る。答えは赤をタップ</span></span>
          <ArrowRight size={18} />
        </button>
        <button
          onClick={() => setRand(!rand)}
          className={`card-btn mb-3 flex w-full items-center justify-between rounded-xl border p-3 text-sm font-bold ${rand ? 'border-emerald-400 bg-emerald-500/15' : 'border-white/15 bg-white/5'}`}
        >
          <span className="flex items-center gap-2">
            <Shuffle size={16} /> 出題順
          </span>
          <span>{rand ? 'シャッフル' : '番号順'}</span>
        </button>

        <div className="mb-3 rounded-2xl border-2 border-amber-400/60 bg-amber-400/10 p-3.5">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-amber-300" />
            <div className="font-black">令和8年度 中間テスト(2026/12/10)ミス帳</div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">実物の25問をストック。間違えた4問と、そこから作った復習問題で穴をふさぐ。</p>
          <div className="mt-2 grid gap-1.5">
            {R8.filter((q) => q.miss !== undefined).map((q) => (
              <div key={q.no} className="rounded-xl bg-black/25 p-2.5 text-[12.5px] leading-snug">
                <div className="font-bold"><span className="mr-1 text-amber-300">問{q.no}</span><Gloss text={q.q} /></div>
                <div className="mt-1"><span className="text-red-300">× 自分:{NUM[q.miss!]} {q.choices[q.miss!]}</span></div>
                <div><span className="text-emerald-300">○ 正解:{NUM[q.answer]} {q.choices[q.answer]}</span></div>
                {q.note && <div className="mt-0.5 text-[11.5px] text-slate-300">{q.note}</div>}
                <MyNote subject="pathology" qid={`r8-${q.no}`} title={`令和8年度 問${q.no} ${q.q}`} />
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-2">
            <button onClick={() => onMc('令和8年度 ミス4問の解き直し', R8.filter((q) => q.miss !== undefined))} className="card-btn flex w-full items-center justify-center gap-2 rounded-xl bg-red-500 py-3 font-black">
              ミス4問だけ解き直す <ArrowRight size={18} />
            </button>
            <button onClick={() => onMc('復習問題(ミス由来)', rand ? shuffle(RV8) : RV8)} className="card-btn flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 font-black text-[#2e1f00]">
              復習問題 {RV8.length}問 <ArrowRight size={18} />
            </button>
            <button onClick={() => onMc('令和8年度 中間テスト', rand ? shuffle(R8) : R8)} className="card-btn flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 py-3 font-bold">
              実物25問をもう一度 <ArrowRight size={18} />
            </button>
          </div>
        </div>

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
            <div className="font-black">令和7年度 中間テスト(4択・25問)</div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">2025年12月4日実施の原文。</p>
          <button
            onClick={() => onMc('令和7年度 中間テスト', rand ? shuffle(R7) : R7)}
            className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-3 font-black text-[#04202e]"
          >
            {R7.length}問を始める <ArrowRight size={18} />
          </button>
        </div>

        <div className="mt-3 rounded-2xl border border-white/15 bg-white/5 p-3.5">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-violet-300" />
            <div className="font-black">令和6年度 中間テスト(4択・25問)</div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">2024年12月5日実施の原文。「誤っているもの」形式が多いので要注意。</p>
          <button
            onClick={() => onMc('令和6年度 中間テスト', rand ? shuffle(R6) : R6)}
            className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 py-3 font-black text-[#150a2e]"
          >
            {R6.length}問を始める <ArrowRight size={18} />
          </button>
        </div>

        <div className="mt-3 rounded-2xl border border-white/15 bg-white/5 p-3.5">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-rose-300" />
            <div className="font-black">小テスト 〇×(1〜7回目・70問)</div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">令和8年度(2026)の小テスト。×の問題は、なぜ×かの理由が出ます。</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
            <Chip on={kai === 0} onClick={() => setKai(0)}>
              全回
            </Chip>
            {[1, 2, 3, 4, 5, 6, 7].map((k) => (
              <Chip key={k} on={kai === k} onClick={() => setKai(k)}>
                {k}回目
              </Chip>
            ))}
          </div>
          <button
            onClick={() => {
              const l = KO.filter((q) => !kai || q.kai === kai)
              onKo(rand ? shuffle(l) : l)
            }}
            className="card-btn mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-3 font-black text-[#2e0a12]"
          >
            {KO.filter((q) => !kai || q.kai === kai).length}問を始める <ArrowRight size={18} />
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">文中の青い下線の用語は、タップすると解説が出ます。</p>
      </div>
    </div>
  )
}

function useQueue<T>(list: T[], onDone: (ok: number, total: number) => void) {
  const [items, setItems] = useState(list)
  const [idx, setIdx] = useState(0)
  const [skipped, setSkipped] = useState<T[]>([])
  const [gate, setGate] = useState(false)
  const total = list.length
  const step = (nok: number, sk: T[]) => {
    if (idx + 1 < items.length) return setIdx(idx + 1)
    if (sk.length) {
      setSkipped(sk)
      return setGate(true)
    }
    onDone(nok, total)
  }
  const remaining = gate ? skipped.length : items.length - idx + skipped.length
  return {
    q: items[idx],
    done: total - remaining,
    total,
    gate,
    skippedN: skipped.length,
    next: (nok: number) => step(nok, skipped),
    skip: (nok: number) => {
      const sk = [...skipped, items[idx]]
      setSkipped(sk)
      step(nok, sk)
    },
    solveSkipped: () => {
      setItems([...skipped, ...(gate ? [] : items.slice(idx))])
      setIdx(0)
      setSkipped([])
      setGate(false)
    },
  }
}

function Gate({ n, onSolve, onFinish }: { n: number; onSolve: () => void; onFinish: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
      <div className="text-5xl">⏭️</div>
      <h2 className="mt-3 text-xl font-black">飛ばした問題が {n}問 あります</h2>
      <p className="mt-1 text-sm text-slate-300">まとめて解きますか?</p>
      <div className="mt-6 grid w-full max-w-xs gap-2.5">
        <button onClick={onSolve} className="card-btn rounded-2xl bg-amber-400 py-3.5 font-black text-[#3b2600]">
          飛ばした{n}問を解く
        </button>
        <button onClick={onFinish} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
          このまま終了する
        </button>
      </div>
    </div>
  )
}

function Header({ title, idx, total, onExit, skipN, onSolve }: { title: string; idx: number; total: number; onExit: () => void; skipN?: number; onSolve?: () => void }) {
  return (
    <div className="px-4 pb-2 safe-top">
      <div className="flex items-center gap-2">
        <button aria-label="中断" onClick={onExit} className="card-btn rounded-lg bg-white/10 p-1.5">
          <ChevronLeft size={18} />
        </button>
        <div className="min-w-0 flex-1 truncate text-xs font-bold text-emerald-300">{title}</div>
        {!!skipN && onSolve && (
          <button onClick={onSolve} className="card-btn rounded-lg bg-amber-400 px-2 py-1 text-[11px] font-black text-[#3b2600]">
            飛ばした{skipN}問を解く
          </button>
        )}
        <div className="text-xs font-bold tabular-nums">
          {Math.min(idx + 1, total)}/{total}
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
  const [shown, setShown] = useState(false)
  const [okCount, setOk] = useState(0)
  const Q = useQueue(list, onDone)
  const q = Q.q
  const meta = CATEGORIES[q.cat - 1]

  const grade = (ok: boolean) => {
    record(q.id, ok, ok ? 8 : 0, 0)
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
    const nok = okCount + (ok ? 1 : 0)
    setOk(nok)
    setShown(false)
    Q.next(nok)
  }
  const skip = () => {
    setShown(false)
    Q.skip(okCount)
  }
  if (Q.gate) return <Gate n={Q.skippedN} onSolve={Q.solveSkipped} onFinish={() => onDone(okCount, Q.total)} />

  return (
    <div className="flex h-full flex-col">
      <Header title={`確認練習問題(原文)`} idx={Q.done} total={Q.total} onExit={onExit} skipN={Q.skippedN} onSolve={Q.solveSkipped} />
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
        <MyNote subject="pathology" qid={`p${q.id}`} title={`原文Q${q.id} ${q.q}`} />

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
          <>
            <button onClick={() => setShown(true)} className="card-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-red-600 py-4 text-lg font-black">
              <Eye size={20} /> 答えを見る
            </button>
            <button onClick={skip} className="card-btn mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 py-3 text-sm font-bold">
              <SkipForward size={16} /> 飛ばして次へ
            </button>
          </>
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

export function PlayerMC({ title, list, store, onExit, onDone, limitSec, onAnswer }: { onAnswer?: (q: R7Q, ok: boolean) => void; title: string; list: R7Q[]; store: Store; onExit: () => void; onDone: (ok: number, total: number) => void; limitSec?: number }) {
  const { save, update } = store
  const [picked, setPicked] = useState<number | null>(null)
  const [okCount, setOk] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const Q = useQueue(list, onDone)
  const q = Q.q
  const answered = picked !== null
  const correct = answered && picked === q.answer
  const [left, setLeft] = useState(limitSec ?? 0)
  useEffect(() => {
    if (!limitSec) return
    const t = setInterval(() => setLeft((l) => l - 1), 1000)
    return () => clearInterval(t)
  }, [limitSec])
  useEffect(() => {
    if (limitSec && left <= 0) onDone(okCount, Q.total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  const pick = (i: number) => {
    if (answered) return
    setPicked(i)
    const ok = i === q.answer
    if (ok) setOk((n) => n + 1)
    onAnswer?.(q, ok)
    update((s) => ({ ...s, xp: s.xp + (ok ? 10 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  const next = () => {
    setPicked(null)
    setShowHint(false)
    Q.next(okCount)
  }
  const skip = () => {
    setPicked(null)
    setShowHint(false)
    Q.skip(okCount)
  }
  if (Q.gate) return <Gate n={Q.skippedN} onSolve={Q.solveSkipped} onFinish={() => onDone(okCount, Q.total)} />

  return (
    <div className="flex h-full flex-col">
      <Header title={(limitSec ? `⏱ ${Math.floor(Math.max(left, 0) / 60)}:${String(Math.max(left, 0) % 60).padStart(2, '0')}  ` : '') + (title.startsWith('国試') ? title : title + '(原文)')} idx={Q.done} total={Q.total} onExit={onExit} skipN={Q.skippedN} onSolve={Q.solveSkipped} />
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2">
          <span className="rounded-md bg-sky-600 px-2 py-0.5 text-[11px] font-black">{q.label ?? '問題' + q.no}</span>
        </div>
        <p className="anim-slide mb-4 whitespace-pre-line rounded-2xl border border-white/15 bg-white/5 p-4 text-[17px] font-bold leading-[1.9]" key={q.no}>
          <Gloss text={q.q} />
        </p>
        <MyNote subject="pathology" qid={`${title.startsWith('国試') ? 'kn' : title.includes('国家試験') ? 'ks' : title.includes('令和8') ? 'r8' : title.includes('復習') ? 'rv' : title.includes('令和7') ? 'r7' : 'r6'}-${q.no}`} title={`${title} ${q.label ?? "問" + q.no} ${q.q}`} />
        {q.hint && !answered && (
          <div className="mb-3">
            <button onClick={() => setShowHint((v) => !v)} className={`card-btn rounded-xl border px-3 py-2 text-sm font-bold ${showHint ? 'border-amber-300 bg-amber-300/20 text-amber-200' : 'border-white/20 bg-white/5'}`}>
              💡 ヒント
            </button>
            {showHint && <div className="anim-slide mt-2 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-[14px] leading-relaxed">{q.hint}</div>}
          </div>
        )}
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
                <div className="mt-1 whitespace-pre-line">
                  <span className="font-black text-amber-300">解説:</span> <Gloss text={q.note} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="px-4 pt-2 safe-bottom">
        {answered ? (
          <button onClick={next} className="card-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-400 py-4 text-lg font-black text-[#04231a]">
            次へ <ArrowRight size={20} />
          </button>
        ) : (
          <button onClick={skip} className="card-btn flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 py-4 text-base font-bold">
            <SkipForward size={18} /> 飛ばして次へ
          </button>
        )}
      </div>
    </div>
  )
}

function PlayerKo({ list, store, onExit, onDone }: { list: KoQ[]; store: Store; onExit: () => void; onDone: (ok: number, total: number) => void }) {
  const { save, update } = store
  const [picked, setPicked] = useState<boolean | null>(null)
  const [okCount, setOk] = useState(0)
  const Q = useQueue(list, onDone)
  const q = Q.q
  const answered = picked !== null
  const correct = answered && picked === q.ok

  const pick = (v: boolean) => {
    if (answered) return
    setPicked(v)
    const ok = v === q.ok
    if (ok) setOk((n) => n + 1)
    update((s) => ({ ...s, xp: s.xp + (ok ? 5 : 0) }))
    sfx(ok ? 'correct' : 'wrong', save.settings.sound)
    vibrate(ok ? 20 : [50, 40, 70])
  }
  const next = () => {
    setPicked(null)
    Q.next(okCount)
  }
  const skip = () => {
    setPicked(null)
    Q.skip(okCount)
  }
  if (Q.gate) return <Gate n={Q.skippedN} onSolve={Q.solveSkipped} onFinish={() => onDone(okCount, Q.total)} />

  return (
    <div className="flex h-full flex-col">
      <Header title="小テスト(〇×・原文)" idx={Q.done} total={Q.total} onExit={onExit} skipN={Q.skippedN} onSolve={Q.solveSkipped} />
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2">
          <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-black">
            小テスト{q.kai}回目 ・ 第{q.no}問
          </span>
        </div>
        <p className="anim-slide mb-5 rounded-2xl border border-white/15 bg-white/5 p-4 text-[17px] font-bold leading-[1.9]" key={q.kai * 100 + q.no}>
          <Gloss text={q.s} />
        </p>
        <MyNote subject="pathology" qid={`k${q.kai}-${q.no}`} title={`小テスト${q.kai}-${q.no} ${q.s}`} />
        <div className="grid grid-cols-2 gap-3">
          {[true, false].map((v) => {
            let cls = v ? 'border-emerald-400/60 bg-emerald-500/15' : 'border-rose-400/60 bg-rose-500/15'
            if (answered) {
              if (v === q.ok) cls = 'border-emerald-400 bg-emerald-500/30 anim-glow'
              else if (v === picked) cls = 'border-red-400 bg-red-500/30'
              else cls = 'border-white/10 opacity-50'
            }
            return (
              <button key={String(v)} onClick={() => pick(v)} disabled={answered} className={`card-btn rounded-3xl border-2 py-8 text-6xl font-black ${cls}`}>
                {v ? '〇' : '×'}
              </button>
            )
          })}
        </div>
        {answered && (
          <div className="anim-slide mt-4">
            <div className={`mb-2 text-2xl font-black ${correct ? 'text-emerald-300' : 'text-red-300'}`}>{correct ? '〇 正解!' : '× ざんねん…'}</div>
            <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-3.5 text-[14px] leading-[1.85]">
              <div className="font-bold">答え:{q.ok ? '〇(正しい文)' : '×(誤りの文)'}</div>
              {q.why && (
                <div className="mt-1">
                  <span className="font-black text-amber-300">×の理由:</span> <Gloss text={q.why} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="px-4 pt-2 safe-bottom">
        {answered ? (
          <button onClick={next} className="card-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-400 py-4 text-lg font-black text-[#04231a]">
            次へ <ArrowRight size={20} />
          </button>
        ) : (
          <button onClick={skip} className="card-btn flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 py-4 text-base font-bold">
            <SkipForward size={18} /> 飛ばして次へ
          </button>
        )}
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
