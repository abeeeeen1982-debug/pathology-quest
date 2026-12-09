import { createContext, useContext, useMemo, useState } from 'react'
import { BookMarked, X } from 'lucide-react'
import { GLOSS_RE, entryIndex, entryOf } from '../data/glossary'

type Open = (term: string) => void
const Ctx = createContext<Open>(() => {})

export function GlossProvider({ children }: { children: React.ReactNode }) {
  const [term, setTerm] = useState<string | null>(null)
  const entry = term ? entryOf(term) : undefined
  return (
    <Ctx.Provider value={setTerm}>
      {children}
      {term && entry && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55" onClick={() => setTerm(null)}>
          <div
            className="anim-slide mx-auto w-full max-w-md rounded-t-3xl border border-sky-300/40 bg-[#0e2748] p-4 safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookMarked size={18} className="text-sky-300" />
                <h3 className="text-lg font-black text-sky-200">{term}</h3>
              </div>
              <button aria-label="閉じる" onClick={() => setTerm(null)} className="card-btn rounded-lg bg-white/10 p-1.5">
                <X size={18} />
              </button>
            </div>
            <p className="text-[15px] leading-relaxed">{entry.body}</p>
          </div>
        </div>
      )}
    </Ctx.Provider>
  )
}

// 本文中の用語に、Wikipedia風の下線を付ける(同じ用語は最初の1回だけ)
export function Gloss({ text }: { text: string }) {
  const open = useContext(Ctx)
  const parts = useMemo(() => {
    const out: { s: string; term?: boolean }[] = []
    const seen = new Set<number>()
    let last = 0
    GLOSS_RE.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = GLOSS_RE.exec(text))) {
      const idx = entryIndex(m[0])
      if (idx === undefined || seen.has(idx)) continue
      seen.add(idx)
      if (m.index > last) out.push({ s: text.slice(last, m.index) })
      out.push({ s: m[0], term: true })
      last = m.index + m[0].length
    }
    if (last < text.length) out.push({ s: text.slice(last) })
    return out
  }, [text])

  return (
    <>
      {parts.map((p, i) =>
        p.term ? (
          <span
            key={i}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation()
              open(p.s)
            }}
            className="cursor-pointer text-sky-300 underline decoration-sky-400 decoration-1 underline-offset-[3px]"
          >
            {p.s}
          </span>
        ) : (
          <span key={i}>{p.s}</span>
        ),
      )}
    </>
  )
}

export const useGlossOpen = () => useContext(Ctx)
