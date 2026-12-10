import { useEffect, useState } from 'react'
import { ChevronLeft, Eye, EyeOff } from 'lucide-react'
import { CATEGORIES } from '../data/questions'
import { KO, ORIG60, R6, R7, type R7Q } from '../data/original'
import { R8, RV8 } from '../data/r8'
import { loadTheme } from '../data/kokushiTheme'
import { Gloss } from '../lib/Gloss'
import MyNote from '../lib/MyNote'

const NUM = ['①', '②', '③', '④', '⑤']
type Tab = 'p60' | 'ks' | 'ms' | 'r8' | 'rv' | 'r7' | 'r6' | 'ko'
const TABS: { k: Tab; label: string }[] = [
  { k: 'p60', label: '記述60' },
  { k: 'ms', label: 'ミス4問' },
  { k: 'ks', label: '国試過去問' },
  { k: 'r8', label: '実物25問' },
  { k: 'rv', label: '復習18問' },
  { k: 'r7', label: 'R7' },
  { k: 'r6', label: 'R6' },
  { k: 'ko', label: '小テスト○×' },
]

export default function OrigList({ onBack, tab0, tabs }: { onBack: () => void; tab0?: Tab; tabs?: Tab[] }) {
  const [tab, setTab] = useState<Tab>(tab0 ?? 'p60')
  const [sheet, setSheet] = useState(true)
  const [theme, setTheme] = useState<R7Q[] | null>(null)
  useEffect(() => {
    loadTheme().then(setTheme)
  }, [])
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [cat, setCat] = useState(0)
  const [kai, setKai] = useState(0)
  const toggle = (id: string) => {
    const n = new Set(open)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    setOpen(n)
  }
  const isShown = (id: string) => !sheet || open.has(id)

  const mc = (list: R7Q[], pre: string) =>
    list.map((q) => {
      const id = `${pre}${q.no}`
      const sh = isShown(id)
      return (
        <div key={id} className="rounded-2xl border border-white/15 bg-white/5 p-3">
          <div className="text-[13px] font-bold leading-relaxed">
            <span className="mr-1 text-sky-300">{q.label ?? `問${q.no}`}</span>
            <Gloss text={q.q} />
          </div>
          <div className="mt-2 grid gap-1">
            {q.choices.map((c, i) => (
              <div key={i} className={`rounded-lg px-2.5 py-1.5 text-[13px] leading-snug ${sh && i === q.answer ? 'border border-emerald-400/60 bg-emerald-500/15 font-bold' : 'bg-black/20'}`}>
                <span className="mr-1 text-slate-400">{NUM[i]}</span>
                {c}
              </div>
            ))}
          </div>
          <button
            onClick={() => sheet && toggle(id)}
            className={`card-btn mt-2 w-full rounded-xl p-2 text-left text-[13px] ${sh ? 'border border-emerald-400/40 bg-emerald-500/10' : 'bg-red-600 text-red-100'}`}
          >
            {sh ? (
              <>
                <b>答え {NUM[q.answer]}</b>
                {q.note && <div className="mt-0.5 text-xs text-slate-200"><Gloss text={q.note} /></div>}
              </>
            ) : (
              'タップで答えを表示'
            )}
          </button>
          <MyNote subject="pathology" qid={id} title={`${pre.toUpperCase()}${q.label ?? `問${q.no}`} ${q.q}`} />
        </div>
      )
    })

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-black leading-tight">原文 一覧(縦スクロール)</h1>
            <div className="text-[11px] text-emerald-300">赤い部分をタップで答え</div>
          </div>
          <button
            onClick={() => {
              setSheet(!sheet)
              setOpen(new Set())
            }}
            className={`card-btn flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black ${sheet ? 'bg-red-600' : 'bg-white/10'}`}
          >
            {sheet ? <EyeOff size={14} /> : <Eye size={14} />}
            赤シート{sheet ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="mt-2 flex gap-1.5 text-xs font-bold">
          {TABS.filter((t) => !tabs || tabs.includes(t.k)).map((t) => (
            <button key={t.k} onClick={() => setTab(t.k)} className={`card-btn rounded-full px-3 py-1.5 ${tab === t.k ? 'bg-emerald-500 text-[#04231a]' : 'bg-white/10'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'p60' && (
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
            <Mini on={cat === 0} onClick={() => setCat(0)}>全章</Mini>
            {CATEGORIES.map((c) => (
              <Mini key={c.no} on={cat === c.no} onClick={() => setCat(c.no)}>{c.roman}</Mini>
            ))}
          </div>
        )}
        {tab === 'ko' && (
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
            <Mini on={kai === 0} onClick={() => setKai(0)}>全回</Mini>
            {[1, 2, 3, 4, 5, 6, 7].map((k) => (
              <Mini key={k} on={kai === k} onClick={() => setKai(k)}>{k}回</Mini>
            ))}
          </div>
        )}
      </div>
      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 pb-10 safe-bottom">
        {tab === 'p60' &&
          ORIG60.filter((q) => !cat || q.cat === cat).map((q) => {
            const id = `p${q.id}`
            const sh = isShown(id)
            return (
              <div key={id} className="rounded-2xl border border-white/15 bg-white/5 p-3">
                <div className="text-[13px] font-bold leading-relaxed">
                  <span className="mr-1 text-emerald-300">Q{q.id}</span>
                  <Gloss text={q.q} />
                </div>
                <button
                  onClick={() => sheet && toggle(id)}
                  className={`card-btn mt-2 w-full rounded-xl p-2.5 text-left text-[13px] ${sh ? 'border border-emerald-400/40 bg-emerald-500/10' : 'bg-red-600 text-red-100'}`}
                >
                  {sh ? (
                    <>
                      <div className="font-black text-emerald-200">答え:{q.a}</div>
                      <div className="mt-1 text-xs leading-relaxed text-slate-200"><Gloss text={q.e} /></div>
                    </>
                  ) : (
                    'タップで答えを表示'
                  )}
                </button>
                <MyNote subject="pathology" qid={id} title={`原文Q${q.id} ${q.q}`} />
              </div>
            )
          })}
        {tab === 'ms' && mc(R8.filter((q) => q.miss !== undefined), 'r8-')}
        {tab === 'r8' && mc(R8, 'r8-')}
        {tab === 'rv' && mc(RV8, 'rv-')}
        {tab === 'ks' && mc(theme ?? [], 'kn-')}
        {tab === 'r7' && mc(R7, 'r7-')}
        {tab === 'r6' && mc(R6, 'r6-')}
        {tab === 'ko' &&
          KO.filter((q) => !kai || q.kai === kai).map((q) => {
            const id = `k${q.kai}-${q.no}`
            const sh = isShown(id)
            return (
              <div key={id} className="rounded-2xl border border-white/15 bg-white/5 p-3">
                <div className="text-[13px] leading-relaxed">
                  <span className="mr-1 font-bold text-rose-300">{q.kai}-{q.no}</span>
                  <Gloss text={q.s} />
                </div>
                <button
                  onClick={() => sheet && toggle(id)}
                  className={`card-btn mt-2 w-full rounded-xl p-2 text-left text-[13px] ${sh ? (q.ok ? 'border border-emerald-400/40 bg-emerald-500/10' : 'border border-rose-400/40 bg-rose-500/10') : 'bg-red-600 text-red-100'}`}
                >
                  {sh ? (
                    <>
                      <b>{q.ok ? '〇 正しい' : '× 誤り'}</b>
                      {q.why && <span className="ml-2 text-xs text-slate-200">{q.why}</span>}
                    </>
                  ) : (
                    'タップで〇×を表示'
                  )}
                </button>
                <MyNote subject="pathology" qid={id} title={`小テスト${q.kai}-${q.no} ${q.s}`} />
              </div>
            )
          })}
      </div>
    </div>
  )
}

function Mini({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`card-btn rounded-full px-2.5 py-1 ${on ? 'bg-emerald-500 text-[#04231a]' : 'bg-white/10'}`}>
      {children}
    </button>
  )
}
