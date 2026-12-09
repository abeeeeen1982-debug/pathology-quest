import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, MessageSquare, NotebookPen, Trash2, X } from 'lucide-react'

// 問題ごとの「マイノート」:自分のコメントと、ノートなどの写真を添付する。
// 写真は端末内で縮小・圧縮(長辺1280px・JPEG)してから、この端末のIndexedDBに保存する(外部には送信しない)。
// TOPページのマイノート一覧も同じ保存場所(study-quest-notes)を読む。

export type Note = { text: string; photos: string[]; title?: string; updated?: number }
const EMPTY: Note = { text: '', photos: [] }
const DB = 'study-quest-notes'
const STORE = 'notes'

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function getNote(key: string): Promise<Note> {
  const db = await openDb()
  return new Promise((res) => {
    const q = db.transaction(STORE).objectStore(STORE).get(key)
    q.onsuccess = () => res({ ...EMPTY, ...(q.result ?? {}) })
    q.onerror = () => res(EMPTY)
  })
}
async function putNote(key: string, n: Note): Promise<boolean> {
  const db = await openDb()
  return new Promise((res) => {
    const tx = db.transaction(STORE, 'readwrite')
    if (!n.text && n.photos.length === 0) tx.objectStore(STORE).delete(key)
    else tx.objectStore(STORE).put({ ...n, updated: Date.now() }, key)
    tx.oncomplete = () => res(true)
    tx.onerror = () => res(false)
    tx.onabort = () => res(false)
  })
}
// その科目のノートを新しい順に返す
export async function listNotes(subject: string): Promise<{ key: string; note: Note }[]> {
  const db = await openDb()
  return new Promise((res) => {
    const out: { key: string; note: Note }[] = []
    const c = db.transaction(STORE).objectStore(STORE).openCursor()
    c.onsuccess = () => {
      const cur = c.result
      if (!cur) return res(out.sort((a, b) => (b.note.updated ?? 0) - (a.note.updated ?? 0)))
      if (String(cur.key).startsWith(subject + ':')) out.push({ key: String(cur.key), note: { ...EMPTY, ...cur.value } })
      cur.continue()
    }
    c.onerror = () => res(out)
  })
}
export async function deleteNote(key: string) {
  await putNote(key, EMPTY)
}

// 画像を縮小してJPEGのdataURLにする
function shrink(file: File, max = 1280, quality = 0.72): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      const g = c.getContext('2d')
      if (!g) return rej(new Error('canvas'))
      g.fillStyle = '#fff'
      g.fillRect(0, 0, c.width, c.height)
      g.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      res(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      rej(new Error('image'))
    }
    img.src = url
  })
}

export function Zoom({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-3" onClick={onClose}>
      <button aria-label="閉じる" className="absolute right-3 top-3 rounded-lg bg-white/15 p-2" onClick={onClose}>
        <X size={20} />
      </button>
      <img src={src} alt="拡大" className="max-h-full max-w-full object-contain" />
    </div>
  )
}

export default function MyNote({ subject, qid, title }: { subject: string; qid: number | string; title?: string }) {
  const key = `${subject}:${qid}`
  const [note, setNote] = useState<Note>(EMPTY)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [zoom, setZoom] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const file = useRef<HTMLInputElement>(null)
  const label = title ? title.replace(/\s+/g, ' ').slice(0, 80) : undefined

  useEffect(() => {
    let live = true
    setNote(EMPTY)
    setOpen(false)
    getNote(key)
      .then((n) => {
        if (!live) return
        setNote(n)
        if (n.text || n.photos.length) setOpen(true)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [key])

  const save = useCallback(
    async (n: Note) => {
      const ok = await putNote(key, { ...n, title: label ?? n.title }).catch(() => false)
      setMsg(ok ? '保存しました' : '保存できませんでした(端末の空き容量・プライベートモードを確認)')
      window.setTimeout(() => setMsg(''), 2000)
    },
    [key, label],
  )

  const onText = (text: string) => {
    const n = { ...note, text }
    setNote(n)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void save(n), 600)
  }

  const onFiles = async (files: FileList | null) => {
    if (!files || !files.length) return
    setOpen(true)
    setBusy(true)
    try {
      const add: string[] = []
      for (const f of Array.from(files)) add.push(await shrink(f))
      const n = { ...note, photos: [...note.photos, ...add] }
      setNote(n)
      await save(n)
    } catch {
      setMsg('画像を読み込めませんでした')
    } finally {
      setBusy(false)
      if (file.current) file.current.value = ''
    }
  }

  const del = (i: number) => {
    if (!window.confirm('この写真を削除しますか?')) return
    const n = { ...note, photos: note.photos.filter((_, j) => j !== i) }
    setNote(n)
    void save(n)
  }

  const np = note.photos.length
  const hasText = !!note.text

  return (
    <div className="my-3 rounded-2xl border border-sky-300/30 bg-sky-400/5" onClick={(e) => e.stopPropagation()}>
      <input ref={file} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
      <div className="flex items-center gap-2 px-3 py-2">
        <button onClick={() => setOpen(!open)} className="card-btn flex items-center gap-1.5 text-sm font-bold text-sky-200">
          <NotebookPen size={16} /> マイノート
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button
            aria-label="写真を追加"
            onClick={() => file.current?.click()}
            disabled={busy}
            className={`card-btn relative flex h-10 w-10 items-center justify-center rounded-xl border ${np ? 'border-sky-300 bg-sky-500/30 text-sky-100' : 'border-white/20 bg-white/10 text-slate-200'}`}
          >
            <Camera size={20} />
            {np > 0 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-sky-500 px-1.5 text-[10px] font-black text-[#04202e]">{np}</span>}
          </button>
          <button
            aria-label="コメントを書く"
            onClick={() => setOpen(true)}
            className={`card-btn relative flex h-10 w-10 items-center justify-center rounded-xl border ${hasText ? 'border-amber-300 bg-amber-400/25 text-amber-100' : 'border-white/20 bg-white/10 text-slate-200'}`}
          >
            <MessageSquare size={20} />
            {hasText && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-amber-400" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="space-y-2.5 px-3 pb-3">
          <textarea
            value={note.text}
            onChange={(e) => onText(e.target.value)}
            rows={3}
            placeholder="つまずいたポイント・覚え方などを自由にメモ"
            className="w-full rounded-xl border border-white/20 bg-black/30 p-2.5 text-[14px] leading-relaxed outline-none placeholder:text-slate-500"
            style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
          />
          {np > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {note.photos.map((p, i) => (
                <div key={i} className="relative">
                  <img src={p} alt={`ノート写真${i + 1}`} onClick={() => setZoom(p)} className="aspect-square w-full rounded-lg border border-white/20 object-cover" />
                  <button aria-label="写真を削除" onClick={() => del(i)} className="card-btn absolute right-1 top-1 rounded-md bg-black/70 p-1">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="min-h-4 text-[11px] text-slate-400">{busy ? '写真を処理中…' : msg || '写真は縮小して、この端末の中だけに保存されます。'}</div>
        </div>
      )}
      {zoom && <Zoom src={zoom} onClose={() => setZoom(null)} />}
    </div>
  )
}
