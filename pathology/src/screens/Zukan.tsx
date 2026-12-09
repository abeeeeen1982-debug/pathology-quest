import { useMemo, useState } from 'react'
import { Bookmark, BookmarkCheck, ChevronLeft, Eye, EyeOff, Search } from 'lucide-react'
import { CATEGORIES, QUESTIONS } from '../data/questions'
import { PAST_EXAMS, SHOUTEST } from '../data/notes'
import type { useSave } from '../lib/store'
import { Gloss } from '../lib/Gloss'
import MyNote from '../lib/MyNote'

type Store = ReturnType<typeof useSave>
type Tab = 'q' | 'short' | 'past'
const NUM = ['①', '②', '③', '④']

export default function Zukan({ store, onBack }: { store: Store; onBack: () => void }) {
  const { save, toggleFlag } = store
  const [tab, setTab] = useState<Tab>('q')
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState(0) // 0=全て
  const [onlyHigh, setOnlyHigh] = useState(false)
  const [onlyFlag, setOnlyFlag] = useState(false)
  const [sheet, setSheet] = useState(true) // 赤シート
  const [open, setOpen] = useState<Set<number>>(new Set())

  const list = useMemo(() => {
    const k = query.trim().toLowerCase()
    return QUESTIONS.filter((q) => {
      if (cat && q.cat !== cat) return false
      if (onlyHigh && !q.high) return false
      if (onlyFlag && !save.flags.includes(q.id)) return false
      if (!k) return true
      return (q.q + q.choices.join('') + q.explain + q.badges.join('')).toLowerCase().includes(k)
    })
  }, [query, cat, onlyHigh, onlyFlag, save.flags])

  const toggleOpen = (id: number) =>
    setOpen((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <h1 className="flex-1 text-lg font-black">図鑑・復習シート</h1>
          {tab === 'q' && (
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
          )}
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5 text-xs font-bold">
          {(
            [
              ['q', '全60問'],
              ['short', '小テスト1〜7回'],
              ['past', '過去問R6/R7'],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)} className={`card-btn rounded-xl py-2 ${tab === t ? 'bg-emerald-500 text-[#04231a]' : 'bg-white/10'}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'q' && (
          <>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3">
              <Search size={16} className="text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="キーワード検索(例:ビタミン、梗塞)"
                className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-500"
                style={{ userSelect: 'text' }}
              />
            </div>
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
              <Chip on={cat === 0} onClick={() => setCat(0)}>
                全章
              </Chip>
              {CATEGORIES.map((c) => (
                <Chip key={c.no} on={cat === c.no} onClick={() => setCat(c.no)}>
                  {c.roman}
                </Chip>
              ))}
              <Chip on={onlyHigh} onClick={() => setOnlyHigh(!onlyHigh)} red>
                超頻出
              </Chip>
              <Chip on={onlyFlag} onClick={() => setOnlyFlag(!onlyFlag)} amber>
                復習
              </Chip>
            </div>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
        {tab === 'q' && (
          <div className="space-y-3">
            <div className="text-xs text-slate-400">{list.length}問 ／ 赤い範囲をタップで答えを表示</div>
            {list.map((q) => {
              const shown = !sheet || open.has(q.id)
              const flagged = save.flags.includes(q.id)
              return (
                <div key={q.id} className={`rounded-2xl border p-3 ${q.high ? 'border-red-400/40 bg-red-950/25' : 'border-white/15 bg-white/5'}`}>
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">問{String(q.id).padStart(2, '0')}</span>
                    {q.high && <span className="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-black">超頻出</span>}
                    {q.badges.map((b) => (
                      <span key={b} className="rounded-md bg-rose-700/80 px-1.5 py-0.5 text-[10px] font-bold">
                        {b}
                      </span>
                    ))}
                    <button onClick={() => toggleFlag(q.id)} aria-label="復習フラグ" className={`card-btn ml-auto rounded-lg p-1.5 ${flagged ? 'bg-amber-300/25 text-amber-200' : 'bg-white/10'}`}>
                      {flagged ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                    </button>
                  </div>
                  <p className="mb-2 text-[15px] font-bold leading-relaxed"><Gloss text={q.q} /></p>
                  <ul className="mb-2 space-y-1 text-[13px] text-slate-200">
                    {q.choices.map((c, i) => (
                      <li key={i}>
                        {NUM[i]} {c}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => sheet && toggleOpen(q.id)}
                    className={`card-btn w-full rounded-xl p-2.5 text-left text-[13px] ${shown ? 'border border-emerald-400/40 bg-emerald-500/10' : 'bg-red-600 text-red-100'}`}
                  >
                    {shown ? (
                      <>
                        <div className="font-black text-emerald-300">
                          正解:{NUM[q.answer]} {q.choices[q.answer]}
                        </div>
                        <div className="mt-1 leading-relaxed text-slate-100"><Gloss text={q.explain} /></div>
                      </>
                    ) : (
                      <div className="py-2 text-center font-black tracking-widest">タップで答えを表示</div>
                    )}
                  </button>
                  <MyNote subject="pathology" qid={q.id} title={`問${q.id} ${q.q}`} />
                </div>
              )
            })}
            {list.length === 0 && <div className="py-10 text-center text-sm text-slate-400">該当する問題がありません</div>}
          </div>
        )}

        {tab === 'short' && (
          <div className="space-y-3">
            <div className="text-xs text-slate-400">各回1〜10の〇×と、×になる理由の超短縮メモ</div>
            {SHOUTEST.map((s) => (
              <div key={s.kai} className="rounded-2xl border border-white/15 bg-white/5 p-3">
                <div className="mb-1 text-sm font-black text-emerald-300">{s.kai}回目</div>
                <div className="mb-1.5 font-mono text-[13px] font-bold text-red-300">{s.marks}</div>
                <div className="text-[13px] leading-relaxed text-slate-100">{s.memo}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'past' && (
          <div className="space-y-5">
            {PAST_EXAMS.map((e) => (
              <div key={e.title}>
                <h3 className="mb-2 text-sm font-black text-emerald-300">{e.title}</h3>
                <div className="space-y-2">
                  {e.rows.map((r) => (
                    <div key={r.range} className="rounded-2xl border border-white/15 bg-white/5 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black">{r.range}</span>
                        <span className="font-mono text-xs font-bold text-red-300">{r.answers}</span>
                      </div>
                      <div className="mt-1 text-[13px] leading-relaxed text-slate-100">{r.points}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Chip({ on, onClick, children, red, amber }: { on: boolean; onClick: () => void; children: React.ReactNode; red?: boolean; amber?: boolean }) {
  const onCls = red ? 'bg-red-600' : amber ? 'bg-amber-400 text-[#3b2600]' : 'bg-emerald-500 text-[#04231a]'
  return (
    <button onClick={onClick} className={`card-btn shrink-0 rounded-full px-3.5 py-1.5 ${on ? onCls : 'bg-white/10'}`}>
      {children}
    </button>
  )
}
