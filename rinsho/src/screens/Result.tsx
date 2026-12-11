import { useEffect, useRef } from 'react'
import { Flame, Home as HomeIcon, RotateCcw } from 'lucide-react'
import { CATEGORIES, QUESTIONS } from '../data/questions'
import { levelOf, shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import type { QuizConfig, Summary } from '../lib/types'
import { sfx } from '../lib/sound'
import { Gloss } from '../lib/Gloss'
import MyNote from '../lib/MyNote'

type Store = ReturnType<typeof useSave>

const rankOf = (score: number) => (score >= 32 ? 'S' : score >= 28 ? 'A' : score >= 21 ? 'B' : 'C')
const RANK_COLOR: Record<string, string> = {
  S: 'from-amber-300 to-yellow-500 text-[#3b2600]',
  A: 'from-emerald-300 to-emerald-500 text-[#04231a]',
  B: 'from-sky-300 to-sky-500 text-[#04202e]',
  C: 'from-slate-300 to-slate-500 text-[#10151c]',
}

export default function Result({
  summary,
  store,
  onHome,
  onRetry,
  onStart,
}: {
  summary: Summary
  store: Store
  onHome: () => void
  onRetry: () => void
  onStart: (c: QuizConfig) => void
}) {
  const { save, update } = store
  const { cfg, results, total } = summary
  const correct = results.filter((r) => r.ok).length
  const wrong = results.filter((r) => !r.ok)
  const isExam = cfg.mode === 'exam'
  const score = correct
  const rank = rankOf(score)
  const pass = score >= 21
  const allClear = !isExam && !summary.defeated && results.length === total && wrong.length === 0
  const done = useRef(false)

  useEffect(() => {
    if (done.current) return
    done.current = true
    if (isExam) update((s) => ({ ...s, examCount: s.examCount + 1, bestExam: Math.max(s.bestExam, score) }))
    sfx(summary.defeated || (isExam && !pass) ? 'fail' : 'clear', save.settings.sound)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 分野別の分析
  const byCat = CATEGORIES.map((c) => {
    const rs = results.filter((r) => QUESTIONS.find((q) => q.id === r.id)!.cat === c.no)
    return { c, n: rs.length, ok: rs.filter((r) => r.ok).length }
  }).filter((x) => x.n > 0)
  const weakest = [...byCat].sort((a, b) => a.ok / a.n - b.ok / b.n)[0]

  const title = isExam
    ? summary.timeUp
      ? '⏰ タイムアップ!'
      : pass
        ? '🎉 合格ライン突破!'
        : '📘 あと一歩!'
    : summary.defeated
      ? '💀 力尽きた…'
      : allClear
        ? '🏆 ステージ制覇!'
        : '⚔ クエスト終了'

  const m = Math.floor(summary.secondsUsed / 60)
  const s = summary.secondsUsed % 60

  return (
    <div className="h-full overflow-y-auto px-4 pb-8 safe-top safe-bottom">
      <div className="anim-pop mt-2 text-center">
        <div className="text-2xl font-black">{title}</div>
        <div className="text-xs text-emerald-300">{cfg.title}</div>
      </div>

      {isExam ? (
        <div className="mt-4 flex items-center justify-center gap-5 rounded-3xl border border-white/15 bg-white/5 p-5">
          <div className={`flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br text-6xl font-black shadow-xl ${RANK_COLOR[rank]}`}>{rank}</div>
          <div>
            <div className="text-4xl font-black">
              {score}
              <span className="text-lg text-slate-300"> / {total}</span>
            </div>
            <div className={`text-sm font-bold ${pass ? 'text-emerald-300' : 'text-red-300'}`}>{pass ? '合格(60%以上)' : '不合格(60%未満)'}</div>
            <div className="text-xs text-slate-300">所要 {m}分{String(s).padStart(2, '0')}秒</div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-3xl border border-white/15 bg-white/5 p-5 text-center">
          <div className="text-5xl font-black">
            {correct}
            <span className="text-xl text-slate-300"> / {results.length}問正解</span>
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <Box label="獲得XP" value={`+${summary.xpGained}`} />
        <Box label="最大コンボ" value={`${summary.maxCombo}`} />
        <Box label="現在Lv" value={`${levelOf(save.xp)}`} />
      </div>

      {/* 苦手分野の分析 */}
      {byCat.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-sm font-bold text-emerald-300">▼ 分野別の正答率</h3>
          <div className="space-y-2">
            {byCat.map(({ c, n, ok }) => {
              const p = Math.round((ok / n) * 100)
              return (
                <div key={c.no}>
                  <div className="flex justify-between text-xs">
                    <span>
                      {c.roman}. {c.short}
                    </span>
                    <span className="font-bold">
                      {ok}/{n}({p}%)
                    </span>
                  </div>
                  <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-black/40">
                    <div className={`h-full ${p >= 80 ? 'bg-emerald-400' : p >= 60 ? 'bg-amber-400' : 'bg-red-500'}`} style={{ width: `${p}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          {weakest && weakest.ok < weakest.n && (
            <p className="mt-2 text-xs text-amber-200">
              💡 いちばんの弱点は「{weakest.c.roman}. {weakest.c.name}」。ステージ攻略でここを重点的に!
            </p>
          )}
        </div>
      )}

      {/* 間違えた問題 */}
      {wrong.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-sm font-bold text-red-300">▼ 間違えた問題({wrong.length}問・リベンジ行き)</h3>
          <div className="space-y-2.5">
            {wrong.map(({ id }) => {
              const q = QUESTIONS.find((x) => x.id === id)!
              return (
                <div key={id} className="rounded-2xl border border-red-400/30 bg-red-950/20 p-3">
                  <div className="text-[11px] font-bold text-red-300">問{String(id).padStart(2, '0')}</div>
                  <div className="text-sm font-bold"><Gloss text={q.q} /></div>
                  <div className="mt-1 text-sm text-emerald-300">
                    正解:{q.choices[q.answer]}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-200"><Gloss text={q.explain} /></p>
                  <MyNote subject="rinsho" qid={q.id} title={`問${q.id} ${q.q}`} />
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-2.5">
        {wrong.length > 0 && !isExam && (
          <button
            onClick={() => onStart({ mode: 'revenge', title: 'リベンジモード', ids: shuffle(wrong.map((w) => w.id)), monster: '🔥' })}
            className="card-btn flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#a1520a] to-[#e08a1e] py-3.5 font-black"
          >
            <Flame size={18} /> 間違えた問題にリベンジ
          </button>
        )}
        <button onClick={onRetry} className="card-btn flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
          <RotateCcw size={18} /> もう一度挑戦
        </button>
        <button onClick={onHome} className="card-btn flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
          <HomeIcon size={18} /> {/^(例題|問[0-9])/.test(summary.cfg.title) ? "テキストの位置へ戻る" : "ホームへ"}
        </button>
      </div>
    </div>
  )
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/30 py-2">
      <div className="text-[10px] text-slate-300">{label}</div>
      <div className="text-lg font-extrabold">{value}</div>
    </div>
  )
}
