import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Bookmark, BookmarkCheck, Heart, Lightbulb, LogOut, MessageSquareText, Timer, Volume2, VolumeX } from 'lucide-react'
import { QUESTIONS } from '../data/questions'
import { helpOf } from '../data/helps'
import SimpleText from './SimpleText'
import { Gloss } from '../lib/Gloss'
import { MapHint, MapPoints } from '../lib/MapPoints'
import { refByQ } from '../lib/mapref'
import MyNote from '../lib/MyNote'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import type { QuizConfig, Summary } from '../lib/types'
import { ConfirmModal } from './Home'
import { sfx, vibrate } from '../lib/sound'

type Store = ReturnType<typeof useSave>

const MAX_HP = 5
const EXAM_SECONDS = 30 * 60
const NUM = ['①', '②', '③', '④']

export default function Quiz({
  cfg,
  store,
  onExit,
  onFinish,
}: {
  cfg: QuizConfig
  store: Store
  onExit: () => void
  onFinish: (s: Summary) => void
}) {
  const { save, update, record, toggleFlag } = store
  const { sound, shuffle: doShuffle } = save.settings
  const isExam = cfg.mode === 'exam'
  const hasHp = cfg.mode === 'stage' || cfg.mode === 'boss'
  const hasMonster = cfg.mode !== 'exam'
  const plain = !!cfg.plain

  const questions = useMemo(() => cfg.ids.map((id) => QUESTIONS.find((q) => q.id === id)!), [cfg.ids])
  const total = questions.length

  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null) // 表示上の位置
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [hp, setHp] = useState(MAX_HP)
  const [results, setResults] = useState<{ id: number; ok: boolean }[]>([])
  const [xpGained, setXpGained] = useState(0)
  const [fx, setFx] = useState<{ kind: 'ok' | 'ng'; n: number } | null>(null)
  const [left, setLeft] = useState(EXAM_SECONDS)
  const [askExit, setAskExit] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [floatXp, setFloatXp] = useState<{ n: number; v: number } | null>(null)

  const q = questions[idx]
  const perm = useMemo(() => (doShuffle ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3]), [idx, doShuffle])

  // 最新値を保持(タイマーの終了処理用)
  const live = useRef({ results, maxCombo, xpGained })
  live.current = { results, maxCombo, xpGained }
  const finished = useRef(false)

  const finish = (defeated: boolean, timeUp: boolean, over?: { results: { id: number; ok: boolean }[]; maxCombo: number; xpGained: number }) => {
    if (finished.current) return
    finished.current = true
    const v = over ?? live.current
    onFinish({
      cfg,
      results: v.results,
      total,
      maxCombo: v.maxCombo,
      xpGained: v.xpGained,
      defeated,
      timeUp,
      secondsUsed: isExam ? EXAM_SECONDS - left : 0,
    })
  }

  // 本番シミュレーションのタイマー
  useEffect(() => {
    if (!isExam) return
    const t = setInterval(() => setLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [isExam])
  useEffect(() => {
    if (isExam && left <= 0) finish(false, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  const answered = picked !== null
  const origPicked = picked === null ? null : perm[picked]
  const correct = answered && origPicked === q.answer
  const defeated = hasHp && hp <= 0
  const monsterLeft = total - results.filter((r) => r.ok).length

  const pick = (i: number) => {
    if (answered) return
    const ok = perm[i] === q.answer
    const nc = ok ? combo + 1 : 0
    const gain = ok ? 10 + Math.min(nc, 10) * 2 + (cfg.mode === 'boss' ? 5 : 0) : 0
    setPicked(i)
    setCombo(nc)
    setMaxCombo((m) => Math.max(m, nc))
    setResults((r) => [...r, { id: q.id, ok }])
    setXpGained((x) => x + gain)
    setFx({ kind: ok ? 'ok' : 'ng', n: Date.now() })
    if (ok) setFloatXp({ n: Date.now(), v: gain })
    if (!ok && hasHp) setHp((h) => h - 1)
    record(q.id, ok, gain, nc)
    if (ok) {
      sfx(nc >= 3 && nc % 3 === 0 ? 'combo' : 'correct', sound, nc)
      vibrate(20)
    } else {
      sfx('wrong', sound)
      vibrate([60, 40, 90])
    }
  }

  const next = () => {
    sfx('tap', sound)
    if (defeated) return finish(true, false)
    if (idx + 1 >= total) return finish(false, false)
    setIdx(idx + 1)
    setPicked(null)
    setFx(null)
    setFloatXp(null)
    setShowHint(false)
    setShowMap(false)
  }

  
  const mm = String(Math.max(0, Math.floor(left / 60))).padStart(2, '0')
  const ss = String(Math.max(0, left % 60)).padStart(2, '0')
  const flagged = save.flags.includes(q.id)

  return (
    <div
      key={fx?.kind === 'ng' ? fx.n : 'stable'}
      className={`relative flex h-full flex-col ${fx?.kind === 'ng' ? 'anim-shake anim-redflash' : ''}`}
    >
      {/* ヘッダー */}
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="中断" onClick={() => setAskExit(true)} className="card-btn rounded-lg bg-white/10 p-1.5">
            <LogOut size={16} />
          </button>
          <div className="min-w-0 flex-1 truncate text-xs font-bold text-emerald-300">{cfg.title}</div>
          {isExam && (
            <div className={`flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-black tabular-nums ${left < 300 ? 'bg-red-600/80' : 'bg-black/30'}`}>
              <Timer size={14} />
              {mm}:{ss}
            </div>
          )}
          <button
            aria-label={sound ? '音をオフ' : '音をオン'}
            onClick={() => {
              if (!sound) sfx('tap', true)
              update((s) => ({ ...s, settings: { ...s.settings, sound: !s.settings.sound } }))
            }}
            className={`card-btn rounded-lg p-1.5 ${sound ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10 text-slate-400'}`}
          >
            {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          {hasHp && (
            <div className="flex gap-0.5">
              {Array.from({ length: MAX_HP }).map((_, i) => (
                <Heart key={i} size={16} className={i < hp ? 'fill-red-500 text-red-500' : 'text-slate-600'} />
              ))}
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/40">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 transition-all" style={{ width: `${(idx / total) * 100}%` }} />
          </div>
          <div className="text-xs font-bold tabular-nums">
            {idx + 1}/{total}
          </div>
          {combo >= 2 && (
            <div key={combo} className="anim-pop rounded-md bg-amber-400 px-1.5 py-0.5 text-[11px] font-black text-[#3b2600]">
              {combo} COMBO
            </div>
          )}
        </div>

        {hasMonster && (
          <div className="mt-2 flex items-center gap-3 rounded-xl bg-black/25 px-3 py-2">
            <div key={`m${results.filter((r) => r.ok).length}`} className={`text-4xl ${correct ? 'anim-hit' : 'anim-bob'}`}>
              {cfg.monster}
            </div>
            <div className="flex-1">
              <div className="text-[11px] text-slate-300">モンスターHP {monsterLeft}/{total}</div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/50">
                <div className="h-full bg-gradient-to-r from-rose-600 to-red-400 transition-all duration-500" style={{ width: `${(monsterLeft / total) * 100}%` }} />
              </div>
            </div>
            {floatXp && (
              <div key={floatXp.n} className="anim-float text-sm font-black text-lime-300">
                +{floatXp.v}XP
              </div>
            )}
          </div>
        )}
      </div>

      {/* 問題 */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold">問{String(q.id).padStart(2, '0')}</span>
          {q.high && <span className="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-black">超頻出</span>}
          {q.badges.map((b) => (
            <span key={b} className="rounded-md bg-rose-700/80 px-2 py-0.5 text-[11px] font-bold">
              {b}出題
            </span>
          ))}
        </div>
        <p className={`anim-slide mb-4 rounded-2xl border p-4 text-[17px] font-bold leading-relaxed ${q.high ? 'border-red-400/40 bg-red-950/30' : 'border-white/15 bg-white/5'}`} key={`q${idx}`}>
          <Gloss text={plain ? helpOf(q.id).simple : q.q} />
        </p>
        {plain && (
          <details className="-mt-2 mb-3 rounded-xl bg-black/20 px-3 py-2 text-[13px] text-slate-300">
            <summary className="cursor-pointer font-bold">もとの問題文を見る</summary>
            <div className="mt-1 leading-relaxed"><Gloss text={q.q} /></div>
          </details>
        )}
        <MyNote subject="pathology" qid={q.id} title={`問${q.id} ${q.q}`} />

        {/* ヒント / シンプルテキスト */}
        <div className={`-mt-1 mb-3 ${isExam ? 'hidden' : ''}`}>
          <div className="grid grid-cols-2 gap-2">
            {!answered && (
              <button
                onClick={() => {
                  sfx('tap', sound)
                  setShowHint((v) => !v)
                }}
                className={`card-btn flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold ${showHint ? 'border-amber-300 bg-amber-300/20 text-amber-200' : 'border-white/20 bg-white/5'}`}
              >
                <Lightbulb size={16} /> ヒント
              </button>
            )}
            <button
              onClick={() => {
                sfx('tap', sound)
                setShowMap(true)
              }}
              className={`card-btn flex items-center justify-center gap-1.5 rounded-xl border border-sky-300/50 bg-sky-300/10 py-2.5 text-sm font-bold text-sky-100 ${answered ? 'col-span-2' : ''}`}
            >
              <MessageSquareText size={16} /> シンプルテキスト
            </button>
          </div>
          {showHint && !answered && (
            <div className="anim-slide mt-2 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-[14px] leading-relaxed">
              <span className="mr-1 font-black text-amber-300">💡 ヒント</span>
              {helpOf(q.id).hint}
              <MapHint r={refByQ(q.id)} />
            </div>
          )}
        </div>

        <div className="grid gap-2.5">
          {perm.map((orig, i) => {
            const isAns = orig === q.answer
            const isPicked = picked === i
            let cls = 'border-white/20 bg-white/5'
            if (answered) {
              if (isAns) cls = 'border-emerald-400 bg-emerald-500/25 anim-glow'
              else if (isPicked) cls = 'border-red-400 bg-red-500/25'
              else cls = 'border-white/10 bg-white/[.02] opacity-60'
            }
            return (
              <button
                key={`${idx}-${i}`}
                onClick={() => pick(i)}
                disabled={answered}
                className={`card-btn flex min-h-[3.6rem] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] font-semibold leading-snug ${cls}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/35 text-sm font-black">{NUM[i]}</span>
                <span className="flex-1">{q.choices[orig]}</span>
                {answered && isAns && <span className="text-xl font-black text-emerald-300">〇</span>}
                {answered && isPicked && !isAns && <span className="text-xl font-black text-red-300">×</span>}
              </button>
            )
          })}
        </div>

        {answered && (
          <div className="anim-slide mt-4">
            <div className={`mb-2 text-2xl font-black ${correct ? 'text-emerald-300' : 'text-red-300'}`}>
              {correct ? '〇 正解!' : '× ざんねん…'}
            </div>
            {plain && (
              <div className="rounded-2xl border border-emerald-300/40 bg-emerald-300/10 p-3.5">
                <div className="mb-1 text-sm font-bold">正解:{NUM[perm.indexOf(q.answer)]} {q.choices[q.answer]}</div>
                <div className="mt-2 text-xs font-black text-emerald-300">🌱 ひとことで言うと</div>
                <p className="text-[14px] leading-relaxed text-slate-100">{helpOf(q.id).hint}</p>
                <div className="mt-2.5 text-xs font-black text-amber-300">📖 くわしく</div>
                <p className="text-[14px] leading-relaxed text-slate-100"><Gloss text={q.explain} /></p>
                {helpOf(q.id).trend && (
                  <>
                    <div className="mt-2.5 text-xs font-black text-rose-300">⚠ 試験でのひっかけ</div>
                    <p className="text-[14px] leading-relaxed text-slate-100">{helpOf(q.id).trend}</p>
                  </>
                )}
              </div>
            )}
            {!isExam && !plain && (
              <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-3.5">
                <div className="mb-1 text-xs font-black text-amber-300">★ 試験に出るポイント・ひっかけ対策</div>
                <div className="mb-1 text-sm font-bold">正解:{NUM[perm.indexOf(q.answer)]} {q.choices[q.answer]}</div>
                <p className="text-[14px] leading-relaxed text-slate-100"><Gloss text={q.explain} /></p>
              </div>
            )}
            {!isExam && <MapPoints r={refByQ(q.id)} />}
            {isExam && !correct && (
              <div className="rounded-xl bg-black/30 p-3 text-sm">
                正解:{NUM[perm.indexOf(q.answer)]} {q.choices[q.answer]}
              </div>
            )}
            <button
              onClick={() => toggleFlag(q.id)}
              className={`card-btn mt-2.5 flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${flagged ? 'border-amber-300 bg-amber-300/20 text-amber-200' : 'border-white/20 bg-white/5'}`}
            >
              {flagged ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              {flagged ? '復習リストに入れた' : '復習リストに入れる'}
            </button>
          </div>
        )}
      </div>

      {/* 次へ */}
      <div className="px-4 pt-2 safe-bottom">
        <button
          onClick={next}
          disabled={!answered}
          className={`card-btn flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-black shadow-lg transition ${
            answered ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-[#04231a]' : 'bg-white/10 text-white/30'
          }`}
        >
          {defeated ? '力尽きた… 結果へ' : idx + 1 >= total ? '結果を見る' : '次へ'}
          <ArrowRight size={20} />
        </button>
      </div>
      {showMap && <SimpleText overlay focusQ={q.id} onClose={() => setShowMap(false)} />}

      {askExit && (
        <ConfirmModal
          message="このクエストを中断してホームに戻りますか?(進行中の結果は保存されません)"
          okLabel="中断する"
          onOk={onExit}
          onCancel={() => setAskExit(false)}
        />
      )}

    </div>
  )
}
