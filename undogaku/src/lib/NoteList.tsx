import { useEffect, useState } from 'react'
import { ChevronLeft, NotebookPen, Trash2 } from 'lucide-react'
import { deleteNote, listNotes, Zoom, type Note } from './MyNote'

// 自分のマイノート(コメント・写真)を一覧で見直す画面
export default function NoteList({ subject, onBack }: { subject: string; onBack: () => void }) {
  const [items, setItems] = useState<{ key: string; note: Note }[] | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [zoom, setZoom] = useState<string | null>(null)
  const load = () => listNotes(subject).then(setItems).catch(() => setItems([]))
  useEffect(() => {
    void load()
  }, [subject])

  const del = async (key: string) => {
    if (!window.confirm('このノート(コメントと写真)を削除しますか?')) return
    await deleteNote(key)
    void load()
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-black leading-tight">マイノート一覧</h1>
            <div className="text-[11px] text-sky-300">自分のコメント・写真をまとめて見直す</div>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 pb-10 safe-bottom">
        {items === null && <p className="pt-10 text-center text-sm text-slate-400">読み込み中…</p>}
        {items?.length === 0 && (
          <p className="pt-10 text-center text-sm leading-relaxed text-slate-400">
            まだノートがありません。
            <br />
            問題画面の 📷(写真) / 💬(コメント) アイコンから追加できます。
          </p>
        )}
        {items?.map(({ key, note }) => {
          const isOpen = open === key
          return (
            <div key={key} className="rounded-2xl border border-sky-300/30 bg-sky-400/5 p-3">
              <button onClick={() => setOpen(isOpen ? null : key)} className="card-btn w-full text-left">
                <div className="flex items-center gap-1.5 text-[11px] text-sky-300">
                  <NotebookPen size={13} /> {note.updated ? new Date(note.updated).toLocaleDateString('ja-JP') : ''}
                  {note.photos.length > 0 && <span className="rounded-full bg-sky-500 px-1.5 font-black text-[#04202e]">📷{note.photos.length}</span>}
                </div>
                <div className="mt-1 text-[13px] font-bold leading-relaxed">{note.title ?? key.split(':')[1]}</div>
                {!isOpen && note.text && <div className="mt-1 line-clamp-2 text-[13px] text-amber-100">💬 {note.text}</div>}
              </button>
              {isOpen && (
                <div className="mt-2 space-y-2">
                  {note.text && <div className="whitespace-pre-wrap rounded-xl bg-black/30 p-2.5 text-[14px] leading-relaxed">{note.text}</div>}
                  {note.photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {note.photos.map((p, i) => (
                        <img key={i} src={p} alt={`ノート写真${i + 1}`} onClick={() => setZoom(p)} className="aspect-square w-full rounded-lg border border-white/20 object-cover" />
                      ))}
                    </div>
                  )}
                  <button onClick={() => void del(key)} className="card-btn flex items-center gap-1 text-xs font-bold text-red-300">
                    <Trash2 size={13} /> このノートを削除
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {zoom && <Zoom src={zoom} onClose={() => setZoom(null)} />}
    </div>
  )
}
