import { useState } from 'react'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import { CATEGORIES } from '../data/questions'
import { GOROS } from '../data/goro'
import { Gloss } from '../lib/Gloss'

// 語呂合わせ・覚え方のポイント集(追加過去問の範囲)
export default function Goro({ onBack, onSolve }: { onBack: () => void; onSolve: (nos: number[], title: string) => void }) {
  const [cat, setCat] = useState(0) // 0=すべて
  const list = GOROS.filter((g) => !cat || g.cat === cat)

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-black leading-tight">🧠 語呂合わせ・覚え方ポイント集</h1>
            <div className="text-[11px] text-violet-300">追加過去問(村上先生)の範囲・{GOROS.length}項目</div>
          </div>
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto">
          {[{ no: 0, label: 'すべて' }, ...CATEGORIES.map((c) => ({ no: c.no, label: `第${c.roman}章` }))].map((c) => (
            <button key={c.no} onClick={() => setCat(c.no)} className={`card-btn shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${cat === c.no ? 'bg-violet-500 text-white' : 'bg-white/10'}`}>
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
        <p className="mb-3 text-[11px] leading-relaxed text-slate-400">語呂はアプリで作った覚え方です。内容は授業プリントと照らして使ってください。</p>
        <div className="grid gap-3">
          {list.map((g) => (
            <div key={g.t} className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">第{CATEGORIES[g.cat - 1].roman}章</span>
                <span className="font-black">{g.t}</span>
              </div>
              {g.goro && (
                <div className="mb-2 rounded-xl border border-violet-300/40 bg-violet-400/15 px-3 py-2 text-[14px] font-black leading-relaxed text-violet-100">
                  🗣 {g.goro}
                </div>
              )}
              <ul className="space-y-1">
                {g.pts.map((p) => (
                  <li key={p} className="flex gap-1.5 text-[13px] leading-relaxed text-slate-100">
                    <span className="text-amber-300">▸</span>
                    <span><Gloss text={p} /></span>
                  </li>
                ))}
              </ul>
              <button onClick={() => onSolve(g.qs, g.t)} className="card-btn mt-2.5 flex w-full items-center justify-between rounded-xl bg-sky-600/80 px-3 py-2 text-left text-xs font-black text-white">
                <span>📝 関係する過去問を解く(問{g.qs.join('・')})</span>
                <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
