import { Gloss } from './Gloss'
import type { Ref } from './mapref'

// 解答後: テキスト(構造マップ)の該当箇所をそのまま見せる
export function MapPoints({ r }: { r: Ref | null }) {
  if (!r) return null
  return (
    <div className="mt-3 rounded-2xl border border-emerald-300/40 bg-emerald-300/10 p-3.5">
      <div className="text-xs font-black text-emerald-300">📌 テキスト(構造マップ)のポイント</div>
      <div className="mb-1.5 text-[11px] text-slate-300">{r.path}</div>
      <div className="space-y-1.5">
        {r.lines.map((l, i) => (
          <div key={i} style={{ marginLeft: l.depth * 10 }} className="text-[13px] leading-relaxed">
            <span className="font-black text-slate-50">{l.t}</span>
            {l.d && (
              <span className="text-slate-200">
                {' '}
                ― <Gloss text={l.d} />
              </span>
            )}
            {l.w && <div className="mt-0.5 rounded-md bg-red-500/15 px-2 py-0.5 text-[12px] font-bold text-red-200">⚠ <Gloss text={l.w} /></div>}
          </div>
        ))}
      </div>
    </div>
  )
}

// 解答前のヒント: 出る場所とキーワード(答えは出さない)
export function MapHint({ r }: { r: Ref | null }) {
  if (!r) return null
  return (
    <div className="mt-1.5 text-[13px] leading-relaxed">
      <span className="font-black text-amber-300">📍 出る場所</span> {r.path}
      {r.keywords.length > 0 && (
        <div>
          <span className="font-black text-amber-300">🔑 この中のキーワード</span> {r.keywords.join(' / ')}
        </div>
      )}
    </div>
  )
}
