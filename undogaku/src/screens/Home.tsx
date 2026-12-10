import Search from './Search'
import { Lightbulb, Search as SearchIcon } from 'lucide-react'
import { useState } from 'react'
import { ArrowLeft, BookOpen, NotebookPen, FileText, Flame, Network, RotateCcw, Settings, Skull, Swords, Timer, Trophy, Volume2, VolumeX, X } from 'lucide-react'
import { CATEGORIES, QUESTIONS } from '../data/questions'
import { TRENDS } from '../data/notes'
import { catMastered, levelOf, levelProgress, masteryPct, revengeIds, shuffle, titleOf, XP_PER_LEVEL } from '../lib/store'
import type { useSave } from '../lib/store'
import type { QuizConfig } from '../lib/types'
import { sfx } from '../lib/sound'

type Store = ReturnType<typeof useSave>

export default function Home({
  store,
  onStart,
  onZukan,
  onMap,
  onOrig,
  onNotes,
}: {
  store: Store
  onStart: (c: QuizConfig) => void
  onZukan: () => void
  onMap: () => void
  onOrig: () => void
  onNotes: () => void
}) {
  const { save, update, reset } = store
  const [modal, setModal] = useState<null | 'tips' | 'settings'>(null)
  const [askReset, setAskReset] = useState(false)
  const [searching, setSearching] = useState(false)
  const lv = levelOf(save.xp)
  const pct = masteryPct(save)
  const revenge = revengeIds(save)
  const highIds = QUESTIONS.filter((q) => q.high).map((q) => q.id)

  const go = (cfg: QuizConfig) => {
    sfx('tap', save.settings.sound)
    onStart(cfg)
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 pb-8 safe-top safe-bottom">
      {searching && <Search onClose={() => setSearching(false)} />}
      <a href="../index.html" className="card-btn mb-2 inline-flex w-fit items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 no-underline">
        <ArrowLeft size={14} /> TOP(科目えらび)へ
      </a>
      <button onClick={() => setSearching(true)} className="card-btn mb-3 flex w-full items-center gap-2 rounded-xl border border-white/20 bg-black/30 px-3.5 py-2.5 text-left text-sm text-slate-400">
        <SearchIcon size={16} /> 用語・問題・答えを検索
      </button>
      {/* ステータス */}
      <header className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold tracking-[.25em] text-emerald-300">KINESIOLOGY QUEST ・ 中間テスト範囲</div>
            <h1 className="text-2xl font-black">運動学クエスト</h1>
          </div>
          <div className="flex gap-2">
            <button aria-label="攻略の書" onClick={() => setModal('tips')} className="card-btn rounded-xl border border-white/15 bg-white/5 p-2.5">
              <BookOpen size={20} />
            </button>
            <button
              aria-label={save.settings.sound ? '音をオフ' : '音をオン'}
              onClick={() => {
                if (!save.settings.sound) sfx('tap', true)
                update((s) => ({ ...s, settings: { ...s.settings, sound: !s.settings.sound } }))
              }}
              className={`card-btn rounded-xl border border-white/15 p-2.5 ${save.settings.sound ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/5 text-slate-400'}`}
            >
              {save.settings.sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <button aria-label="設定" onClick={() => setModal('settings')} className="card-btn rounded-xl border border-white/15 bg-white/5 p-2.5">
              <Settings size={20} />
            </button>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#12305a] to-[#0d2547] p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-2xl font-black text-[#062018]">
              {lv}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-emerald-200">Lv.{lv}</div>
              <div className="truncate text-lg font-extrabold">{titleOf(lv)}</div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/40">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 transition-all" style={{ width: `${levelProgress(save.xp) * 100}%` }} />
              </div>
              <div className="mt-0.5 text-right text-[10px] text-slate-300">
                XP {save.xp % XP_PER_LEVEL} / {XP_PER_LEVEL}
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <Stat label="マスター率" value={`${pct}%`} />
            <Stat label="最高コンボ" value={`${save.bestCombo}`} />
            <Stat label="模試ベスト" value={save.examCount ? `${save.bestExam}/25` : '—'} />
          </div>
          <button
            onClick={() => setAskReset(true)}
            className="card-btn mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/20 py-2 text-xs font-bold text-slate-200"
          >
            <RotateCcw size={14} /> マスター率などをリセット
          </button>
        </div>
      </header>

      {/* モード */}
      <h2 className="mb-2 text-sm font-bold text-emerald-300">▼ プレイモード</h2>
      <div className="mb-5 grid grid-cols-1 gap-2.5">
        <ModeBtn
          icon={<Lightbulb size={22} />}
          color="from-[#0b7a4b] to-[#2fcf8a]"
          title="🌱 はじめの一歩(超基礎コース)"
          sub="一問一答。短くやさしい問題 → かんたん解説＋くわしい説明"
          onClick={() => go({ mode: 'basic', title: 'はじめの一歩(超基礎コース)', ids: QUESTIONS.map((q) => q.id), plain: true, monster: '🌱' })}
        />
        <ModeBtn
          icon={<Skull size={22} />}
          color="from-[#8e1230] to-[#dc2646]"
          title="過去問ボスラッシュ"
          sub={`令和6年度の過去問 ${highIds.length}問を連続撃破`}
          onClick={() => go({ mode: 'boss', title: '過去問ボスラッシュ', ids: shuffle(highIds), monster: '👹' })}
        />
        <ModeBtn
          icon={<Timer size={22} />}
          color="from-[#0f6a8a] to-[#18a0c9]"
          title="本番シミュレーション"
          sub="国家試験の過去問から25問・30分タイムアタック"
          onClick={() => { location.href = '../kokushi/index.html?sim=u' }}
        />
        <ModeBtn
          icon={<Flame size={22} />}
          color="from-[#a1520a] to-[#e08a1e]"
          title="リベンジモード"
          sub={revenge.length ? `弱点・復習リスト ${revenge.length}問` : '間違えた問題・復習フラグがここに溜まる'}
          disabled={revenge.length === 0}
          onClick={() => go({ mode: 'revenge', title: 'リベンジモード', ids: shuffle(revenge), monster: '🔥' })}
        />
        <ModeBtn icon={<FileText size={22} />} color="from-[#7a4a12] to-[#c98a2b]" title="原文問題集" sub="宮原先生の道しるべ62問＋令和6年度 中間試験25問" onClick={onOrig} />
        <ModeBtn icon={<Network size={22} />} color="from-[#0b6b5a] to-[#14b89a]" title="シンプルテキスト(構造マップ)" sub="全体を俯瞰:章ごとの親子関係・つながりを一望" onClick={onMap} />
        <ModeBtn icon={<NotebookPen size={22} />} color="from-[#0b5f8a] to-[#2a9fd8]" title="マイノート一覧" sub="自分のコメント・写真(ノート)を見直す" onClick={onNotes} />
        <ModeBtn icon={<BookOpen size={22} />} color="from-[#3b3f8f] to-[#6a6fe0]" title="図鑑・復習シート" sub="全70問＋令和6年度の過去問／赤シート機能" onClick={onZukan} />
      </div>

      {/* ステージ */}
      <h2 className="mb-2 text-sm font-bold text-emerald-300">▼ ステージ攻略(全7章)</h2>
      <div className="grid gap-2.5">
        {CATEGORIES.map((c) => {
          const done = catMastered(save, c.no)
          const cleared = done === 10
          return (
            <button
              key={c.no}
              onClick={() =>
                go({
                  mode: 'stage',
                  title: `${c.roman}. ${c.short}`,
                  cat: c.no,
                  ids: QUESTIONS.filter((q) => q.cat === c.no).map((q) => q.id),
                  monster: c.monster,
                })
              }
              className="card-btn flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 text-left"
            >
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${cleared ? 'bg-amber-400/90' : 'bg-black/30'}`}>
                {cleared ? <Trophy size={24} className="text-[#3b2600]" /> : c.monster}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-slate-300">
                  第{c.roman}章 ・ {c.range}
                </div>
                <div className="truncate font-extrabold">{c.short}</div>
                <div className="truncate text-[11px] text-slate-300">{c.name}</div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                  <div className={`h-full ${cleared ? 'bg-amber-300' : 'bg-emerald-400'}`} style={{ width: `${done * 10}%` }} />
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-bold">{done}/10</div>
                {cleared && <div className="text-[10px] text-amber-300">制覇!</div>}
              </div>
            </button>
          )
        })}
      </div>

      <a
        href="../rec/index.html"
        target="_blank"
        rel="noreferrer"
        aria-label="録音ノート"
        className="fixed bottom-[max(env(safe-area-inset-bottom),18px)] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-2xl no-underline shadow-xl"
      >
        🎙️
      </a>
      {modal === 'tips' && (
        <Modal title="📖 攻略の書(宮原先生の出題傾向)" onClose={() => setModal(null)}>
          <div className="space-y-3">
            {TRENDS.map((t) => (
              <div key={t.title} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <div className="mb-1 text-sm font-extrabold text-emerald-300">{t.title}</div>
                <p className="text-[13px] leading-relaxed text-slate-200">{t.body}</p>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {askReset && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-6" onClick={() => setAskReset(false)}>
          <div className="anim-pop w-full max-w-sm rounded-2xl border border-white/20 bg-[#0e2748] p-5" onClick={(e) => e.stopPropagation()}>
            <p className="mb-1 text-base font-black">リセットする範囲を選んでください</p>
            <p className="mb-4 text-xs text-slate-300">リセットすると元に戻せません。</p>
            <div className="grid gap-2.5">
              <button
                onClick={() => {
                  update((s) => ({ ...s, stats: {}, flags: [], bestCombo: 0, bestExam: 0, examCount: 0 }))
                  setAskReset(false)
                  setModal(null)
                }}
                className="card-btn rounded-xl bg-amber-500 px-3 py-3 text-left text-[#2b1a00]"
              >
                <div className="font-black">マスター率だけリセット</div>
                <div className="text-xs">正答履歴・復習リスト・模試ベストを消す(レベル・XPは残る)</div>
              </button>
              <button
                onClick={() => {
                  reset()
                  setAskReset(false)
                  setModal(null)
                }}
                className="card-btn rounded-xl bg-red-600 px-3 py-3 text-left"
              >
                <div className="font-black">すべてリセット</div>
                <div className="text-xs text-red-100">レベル・XPも含めて最初から</div>
              </button>
              <button onClick={() => setAskReset(false)} className="card-btn rounded-xl bg-white/10 py-3 font-bold">
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}

      {modal === 'settings' && (
        <Modal title="⚙ 設定" onClose={() => setModal(null)}>
          <div className="space-y-3">
            <Toggle
              label="効果音"
              icon={save.settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
              on={save.settings.sound}
              onChange={(v) => update((s) => ({ ...s, settings: { ...s.settings, sound: v } }))}
            />
            <Toggle
              label="選択肢をシャッフル"
              icon={<Swords size={18} />}
              on={save.settings.shuffle}
              onChange={(v) => update((s) => ({ ...s, settings: { ...s.settings, shuffle: v } }))}
            />
            <button
              onClick={() => setAskReset(true)}
              className="card-btn flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm font-bold text-red-300"
            >
              <RotateCcw size={16} /> 学習データをリセット
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/30 py-2">
      <div className="text-[10px] text-slate-300">{label}</div>
      <div className="text-base font-extrabold">{value}</div>
    </div>
  )
}

function ModeBtn({
  icon,
  color,
  title,
  sub,
  onClick,
  disabled,
}: {
  icon: React.ReactNode
  color: string
  title: string
  sub: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`card-btn flex items-center gap-3 rounded-2xl bg-gradient-to-r ${color} p-3.5 text-left shadow-md disabled:opacity-40`}
    >
      <div className="rounded-xl bg-black/25 p-2.5">{icon}</div>
      <div className="min-w-0">
        <div className="font-black">{title}</div>
        <div className="text-xs text-white/85">{sub}</div>
      </div>
    </button>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={onClose}>
      <div
        className="anim-slide max-h-[88%] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0e2748] p-4 safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-black">{title}</h3>
          <button aria-label="閉じる" onClick={onClose} className="card-btn rounded-lg bg-white/10 p-1.5">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Toggle({ label, icon, on, onChange }: { label: string; icon: React.ReactNode; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className="card-btn flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/5 p-3">
      <span className="flex items-center gap-2 text-sm font-bold">
        {icon}
        {label}
      </span>
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${on ? 'bg-emerald-500' : 'bg-slate-600'}`}>
        <span className={`h-5 w-5 rounded-full bg-white transition ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

export function ConfirmModal({ message, okLabel, onOk, onCancel }: { message: string; okLabel: string; onOk: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-6" onClick={onCancel}>
      <div className="anim-pop w-full max-w-sm rounded-2xl border border-white/20 bg-[#0e2748] p-5" onClick={(e) => e.stopPropagation()}>
        <p className="mb-4 text-[15px] font-bold leading-relaxed">{message}</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={onCancel} className="card-btn rounded-xl bg-white/10 py-3 font-bold">
            キャンセル
          </button>
          <button onClick={onOk} className="card-btn rounded-xl bg-red-600 py-3 font-black">
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
