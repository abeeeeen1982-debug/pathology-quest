import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ChevronLeft, Layers } from 'lucide-react'
import { CATEGORIES, QUESTIONS } from '../data/questions'
import { CHAPTERS, OVERVIEW, TRAPS_BY_TITLE, type TNode } from '../data/mapdata'
import { helpOf, trendOf } from '../data/helps'
import { Gloss } from '../lib/Gloss'

const DEPTH_COLOR = ['border-emerald-400', 'border-sky-400', 'border-violet-400', 'border-slate-400']
const DEPTH_DOT = ['bg-emerald-400', 'bg-sky-400', 'bg-violet-400', 'bg-slate-400']

const isHigh = (id: number) => QUESTIONS.find((q) => q.id === id)?.high ?? false

function NodeView({ n, depth, deep, focusQ, onSolve }: { n: TNode; depth: number; deep: boolean; focusQ?: number; onSolve?: (ids: number[], title: string, kind?: "kq" | "tk") => void }) {
  const hit = focusQ !== undefined && !!n.qs?.includes(focusQ)
  const showKids = !!n.c && (deep || depth < 1)
  const hiddenCount = n.c && !showKids ? n.c.length : 0
  const d = Math.min(depth, 3)
  return (
    <div className={`relative ml-3 border-l-2 pl-3 ${DEPTH_COLOR[d]}`}>
      <div
        data-hit={hit ? '1' : undefined}
        className={`my-1.5 rounded-xl px-2.5 py-1.5 ${hit ? 'bg-amber-300/20 ring-2 ring-amber-300' : depth === 0 ? 'bg-white/5' : ''}`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${DEPTH_DOT[d]}`} />
          <span className={`font-bold ${depth === 0 ? 'text-[15px]' : 'text-[14px]'}`}><Gloss text={n.t} /></span>
          {n.qs?.map((id) => (
            <button
              key={id}
              onClick={() => onSolve?.([id], `問${id}`)}
              className={`rounded px-1.5 py-px text-[10px] font-black ${id === focusQ ? 'bg-amber-300 text-[#3b2600]' : isHigh(id) ? 'bg-red-600' : 'bg-white/15'}`}
            >
              {isHigh(id) ? '🔥' : ''}問{id}
            </button>
          ))}
          {hiddenCount > 0 && <span className="rounded bg-white/10 px-1.5 py-px text-[10px] text-slate-300">＋{hiddenCount}項目</span>}
        </div>
        {n.d && <div className="mt-0.5 text-[13px] leading-relaxed text-slate-200"><Gloss text={n.d} /></div>}
        {n.w && <div className="mt-1 rounded-md bg-red-500/15 px-2 py-1 text-[12px] font-bold leading-relaxed text-red-200">⚠ <Gloss text={n.w} /></div>}
        {onSolve && (() => {
          // 3つのボタンは、同じ大きさで横にそろえる(2行: 名前 / 問数)
          const btns: { key: string; icon: string; label: string; n: number; cls: string; go: () => void }[] = []
          if (depth === 0 && n.qs && n.qs.length > 0) btns.push({ key: 'ex', icon: '✏️', label: '例題', n: n.qs.length, cls: 'bg-emerald-500 text-[#04231a]', go: () => onSolve(n.qs!, `例題:${n.t}`) })
          if (n.kq && n.kq.length > 0) btns.push({ key: 'kq', icon: '🏛', label: '国家試験', n: n.kq.length, cls: 'bg-sky-500 text-[#04202e]', go: () => onSolve(n.kq!, `国試:${n.t}`, 'kq') })
          if (depth === 0 && TRAPS_BY_TITLE[n.t]) btns.push({ key: 'tk', icon: '🎯', label: 'ひっかけ対策', n: TRAPS_BY_TITLE[n.t].length, cls: 'bg-rose-500 text-white', go: () => onSolve(TRAPS_BY_TITLE[n.t], `ひっかけ対策:${n.t}`, 'tk') })
          if (btns.length === 0) return null
          return (
            <div className={`mt-2 grid gap-1.5 ${btns.length === 1 ? 'grid-cols-1' : btns.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {btns.map((b) => (
                <button key={b.key} onClick={b.go} className={`card-btn flex min-h-[44px] flex-col items-center justify-center rounded-lg px-1 py-1.5 text-center text-[12px] font-black leading-tight ${b.cls}`}>
                  <span className="whitespace-nowrap">{b.icon} {b.label}</span>
                  <span className="text-[11px] font-bold opacity-80">{b.n}問</span>
                </button>
              ))}
            </div>
          )
        })()}
      </div>
      {showKids && n.c!.map((c, i) => <NodeView key={i} n={c} depth={depth + 1} deep={deep} focusQ={focusQ} onSolve={onSolve} />)}
    </div>
  )
}

// 「例題を解いてみる」から戻ったとき、元の位置・表示に戻すための記憶
const memo = { top: 0, deep: false, keep: false }

export default function SimpleText({ onClose, focusQ, overlay, onSolve }: { onClose: () => void; focusQ?: number; overlay?: boolean; onSolve?: (ids: number[], title: string, kind?: "kq" | "tk") => void }) {
  const restore = !focusQ && memo.keep
  const [deep, setDeep] = useState(restore ? memo.deep : !!focusQ) // 問題から開いたときは詳細、ホームからは俯瞰(ざっくり)
  const bodyRef = useRef<HTMLDivElement>(null)
  const q = focusQ ? QUESTIONS.find((x) => x.id === focusQ) : undefined

  // 例題から戻ってきたら、前のスクロール位置へ
  useEffect(() => {
    if (!restore) return
    memo.keep = false
    const top = memo.top
    requestAnimationFrame(() => {
      if (bodyRef.current) bodyRef.current.scrollTop = top
    })
  }, [])

  const solve = onSolve
    ? (ids: number[], title: string, kind?: "kq" | "tk") => {
        memo.top = bodyRef.current?.scrollTop ?? 0
        memo.deep = deep
        memo.keep = true
        onSolve(ids, title, kind)
      }
    : undefined

  // 問題から開いたとき、その項目へ自動スクロール
  useEffect(() => {
    if (!focusQ) return
    const t = setTimeout(() => {
      const el = bodyRef.current?.querySelector('[data-hit="1"]') as HTMLElement | null
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, 150)
    return () => clearTimeout(t)
  }, [focusQ])

  const jump = (cat: number) => {
    const el = bodyRef.current?.querySelector(`#ch-${cat}`) as HTMLElement | null
    el?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  return (
    <div
      className={
        overlay
          ? 'fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-[#0b1f3a]'
          : 'flex h-full flex-col'
      }
    >
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onClose} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-black leading-tight">シンプルテキスト</h1>
            <div className="text-[11px] text-emerald-300">全体の構造マップ(🔥＝超頻出の問題番号)</div>
          </div>
          <button
            onClick={() => setDeep(!deep)}
            className={`card-btn flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black ${deep ? 'bg-sky-500 text-[#04202e]' : 'bg-emerald-500 text-[#04231a]'}`}
          >
            <Layers size={14} />
            {deep ? 'くわしく' : 'ざっくり'}
          </button>
        </div>
      </div>

      <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 pb-10 safe-bottom">
        {/* いまの問題 */}
        {q && (
          <div className="mb-4 rounded-2xl border border-amber-300/50 bg-amber-300/10 p-3">
            <div className="text-[11px] font-black text-amber-300">いまの問題:問{String(q.id).padStart(2, '0')}(下の黄色い枠がその位置)</div>
            <div className="mt-1 text-[14px] font-bold leading-relaxed">{helpOf(q.id).simple}</div>
            <div className="mt-2 border-t border-white/10 pt-2">
              <div className="text-[11px] font-black text-rose-300">📊 出題傾向</div>
              <div className="text-[13px] leading-relaxed">{trendOf(q.id)}</div>
            </div>
          </div>
        )}

        {/* 全体の流れ */}
        <div className="mb-4 rounded-2xl border border-white/15 bg-white/5 p-3">
          <div className="mb-2 text-xs font-black text-emerald-300">▼ 臨床医学総論(第5〜7章)の全体の流れ(タップでその章へ)</div>
          <div className="space-y-1">
            {OVERVIEW.map((o, i) => (
              <div key={o.label}>
                <button onClick={() => o.cat && jump(o.cat)} className="card-btn w-full rounded-xl bg-black/25 px-3 py-2 text-left">
                  <div className="text-sm font-black">{o.label}</div>
                  <div className="text-[12px] text-slate-300">{o.sub}</div>
                </button>
                {i < OVERVIEW.length - 1 && (
                  <div className="flex justify-center py-0.5 text-slate-400">
                    <ArrowDown size={16} />
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {CATEGORIES.map((c) => (
              <button key={c.no} onClick={() => jump(c.no)} className="card-btn rounded-lg bg-white/10 px-1 py-1.5 text-center text-[11px] font-bold leading-tight">
                {c.roman}. {c.short}
              </button>
            ))}
          </div>
        </div>

        {/* 章ごとの構造 */}
        {CHAPTERS.map((ch) => {
          const meta = CATEGORIES[ch.cat - 1]
          return (
            <section key={ch.cat} id={`ch-${ch.cat}`} className="mb-5 scroll-mt-2">
              <div className="rounded-2xl bg-gradient-to-r from-[#12305a] to-[#0d2547] p-3">
                <div className="text-[11px] text-emerald-300">
                  第{meta.roman}章 ・ {meta.range}
                </div>
                <div className="text-base font-black">
                  {meta.monster} {meta.name}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-300">{ch.lead}</p>
              </div>
              <div className="mt-2 -ml-3">
                {ch.nodes.map((n, i) => (
                  <NodeView key={i} n={n} depth={0} deep={deep} focusQ={focusQ} onSolve={solve} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
