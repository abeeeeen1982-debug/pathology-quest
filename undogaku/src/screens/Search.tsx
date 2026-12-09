import { useMemo, useState } from 'react'
import { ChevronLeft, Search as SearchIcon, X } from 'lucide-react'
import { QUESTIONS } from '../data/questions'
import { GLOSSARY } from '../data/glossary'
import { KO, ORIG60, R6, R7 } from '../data/original'
import { useGlossOpen } from '../lib/Gloss'

const NUM = ['①', '②', '③', '④']
const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '')

type Hit = { key: string; tag: string; color: string; title: string; body?: string; glossTerm?: string }
type Item = Hit & { hay: string }

function build(): Item[] {
  const out: Item[] = []
  for (const g of GLOSSARY)
    out.push({ key: 'g' + g.terms[0], tag: '用語', color: 'bg-sky-600', title: g.terms.join(' / '), body: g.body, glossTerm: g.terms[0], hay: norm(g.terms.join('') + g.body) })
  for (const q of QUESTIONS)
    out.push({
      key: 'q' + q.id,
      tag: `図鑑Q${q.id}`,
      color: 'bg-indigo-600',
      title: q.q,
      body: `答え ${NUM[q.answer]} ${q.choices[q.answer]}\n${q.explain}`,
      hay: norm(q.q + q.choices.join('') + q.explain),
    })
  for (const q of ORIG60) out.push({ key: 'o' + q.id, tag: `道しるべ${q.id}`, color: 'bg-emerald-600', title: q.q, body: `答え:${q.a}\n${q.e}`, hay: norm(q.q + q.a + q.e) })
  for (const [pre, list, c] of [['R7', R7, 'bg-sky-700'], ['R6(令和6年度)', R6, 'bg-violet-600']] as const)
    for (const q of list)
      out.push({
        key: pre + q.no,
        tag: `${pre} 問${q.no}`,
        color: c,
        title: q.q + '\n' + q.choices.map((x, i) => NUM[i] + x).join('  '),
        body: `答え ${NUM[q.answer]} ${q.choices[q.answer]}${q.note ? '\n' + q.note : ''}`,
        hay: norm(q.q + q.choices.join('') + (q.note ?? '')),
      })
  for (const q of KO)
    out.push({ key: `k${q.kai}-${q.no}`, tag: `小テスト${q.kai}-${q.no}`, color: 'bg-rose-600', title: q.s, body: `${q.ok ? '〇 正しい' : '× 誤り'}${q.why ? ':' + q.why : ''}`, hay: norm(q.s + (q.why ?? '')) })
  return out
}

function Mark({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>
  const parts: React.ReactNode[] = []
  const low = text.normalize('NFKC').toLowerCase()
  const ql = q.normalize('NFKC').toLowerCase()
  let i = 0
  let k = 0
  // NFKCで長さが変わる文字がある場合は強調を諦める
  if (low.length !== text.length) return <>{text}</>
  for (;;) {
    const j = low.indexOf(ql, i)
    if (j < 0) break
    parts.push(text.slice(i, j))
    parts.push(
      <mark key={k++} className="rounded bg-amber-300 px-0.5 text-[#3b2600]">
        {text.slice(j, j + ql.length)}
      </mark>,
    )
    i = j + ql.length
  }
  parts.push(text.slice(i))
  return <>{parts}</>
}

export default function Search({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const open = useGlossOpen()
  const items = useMemo(build, [])
  const nq = norm(q)
  const hits = useMemo(() => {
    if (!nq) return []
    return items.filter((it) => it.hay.includes(nq))
  }, [items, nq])
  const [limit, setLimit] = useState(40)
  const shown = hits.slice(0, limit)

  return (
    <div className="fixed inset-0 z-[60] mx-auto flex max-w-md flex-col bg-[#0a1b33]">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="閉じる" onClick={onClose} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/20 bg-black/30 px-3 py-2">
            <SearchIcon size={16} className="text-slate-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setLimit(40)
              }}
              placeholder="用語・問題・答えを検索(例:筋紡錘)"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-500"
            />
            {q && (
              <button aria-label="消す" onClick={() => setQ('')}>
                <X size={16} className="text-slate-400" />
              </button>
            )}
          </div>
        </div>
        <div className="mt-1.5 text-[11px] text-slate-400">
          {nq ? `${hits.length}件ヒット` : `用語・図鑑70問・道しるべ62項目・令和6年度 全${items.length}件から検索`}
        </div>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-10 safe-bottom">
        {nq && hits.length === 0 && <p className="pt-10 text-center text-sm text-slate-400">見つかりませんでした。別の言葉で試してください。</p>}
        {shown.map((h) => (
          <div key={h.key} className="rounded-2xl border border-white/15 bg-white/5 p-3">
            <div className="flex items-center gap-1.5">
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-black ${h.color}`}>{h.tag}</span>
              {h.glossTerm && (
                <button onClick={() => open(h.glossTerm!)} className="card-btn ml-auto rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                  解説シート
                </button>
              )}
            </div>
            <div className="mt-1.5 whitespace-pre-wrap text-[13px] font-bold leading-relaxed">
              <Mark text={h.title} q={q.trim()} />
            </div>
            {h.body && (
              <div className="mt-1.5 whitespace-pre-wrap rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-2 text-[12.5px] leading-relaxed">
                <Mark text={h.body} q={q.trim()} />
              </div>
            )}
          </div>
        ))}
        {hits.length > limit && (
          <button onClick={() => setLimit(limit + 40)} className="card-btn w-full rounded-xl bg-white/10 py-3 text-sm font-bold">
            さらに表示({hits.length - limit}件)
          </button>
        )}
      </div>
    </div>
  )
}
