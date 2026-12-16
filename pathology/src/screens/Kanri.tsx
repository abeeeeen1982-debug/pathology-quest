import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, BookText, CalendarDays, ChevronLeft, Eye, EyeOff, Flame, Play, Search, Target } from 'lucide-react'
import { PlayerMC } from './Original'
import type { R7Q } from '../data/original'
import { applyHelp } from '../data/kokushiHelp'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'

// 学習管理(国試ベース):国家試験の過去問(第29〜34回)を全科目・全期間ぶん「ユニット」に区切り、
// 毎日の「今日のやること」(復習+新ユニット)・忘却曲線に沿った復習・合格ゲート(80%)で進める。
// 学校の試験問題はこの管理には入っていない(国試の過去問だけが前提)。

type Store = ReturnType<typeof useSave>
type Raw = [number, number, string, string[], number]
const toQ = ([e, n, q, c, a]: Raw): R7Q => ({ no: e * 1000 + n, q, choices: c, answer: a, label: `第${e}回 問${n}` })

const SUBJECTS = ['医療概論', '衛生・公衆衛生', '関係法規', '解剖学', '生理学', '病理学概論', '臨床医学', '東洋医学概論', '経絡経穴概論', '東洋医学臨床論'] as const
const ICON: Record<string, string> = { 医療概論: '🏥', '衛生・公衆衛生': '🧼', 関係法規: '⚖️', 解剖学: '🦴', 生理学: '❤️', 病理学概論: '🦠', 臨床医学: '🩺', 東洋医学概論: '☯️', 経絡経穴概論: '📍', 東洋医学臨床論: '💉' }
const subjOf = (n: number): string =>
  n <= 4 ? SUBJECTS[0] : n <= 10 ? SUBJECTS[1] : n <= 14 ? SUBJECTS[2] : n <= 23 ? SUBJECTS[3] : n <= 32 ? SUBJECTS[4] : n <= 38 ? SUBJECTS[5] : n <= 90 ? SUBJECTS[6] : n <= 108 ? SUBJECTS[7] : n <= 126 ? SUBJECTS[8] : SUBJECTS[9]
const subjOfQ = (q: R7Q) => subjOf(q.no % 1000)

const UNIT = 10
const PASS = 0.8
const INTERVALS = [1, 1, 3, 7, 14, 30] // 箱(0〜5)ごとの次回までの日数

const KEY = 'kanri-v1'
type QS = { b: number; d: number; n: number; w: number }
type US = { best: number; pass: boolean; tries: number }
type Hist = { t: number; title: string; unit?: string; ok: number; total: number; pass?: boolean }
type St = { q: Record<number, QS>; u: Record<string, US>; exam: string; log: Record<number, number>; done: Record<number, boolean>; hist: Hist[] }
const EMPTY: St = { q: {}, u: {}, exam: '', log: {}, done: {}, hist: [] }
const loadSt = (): St => {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return EMPTY
  }
}
const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5)

type Unit = { id: string; subject: string; idx: number; qs: R7Q[] }

function buildUnits(all: R7Q[]): Record<string, Unit[]> {
  const out: Record<string, Unit[]> = {}
  for (const s of SUBJECTS) {
    // 同じ「問の位置」は同じ分野になりやすいので、位置→回の順に並べて近い内容をまとめる
    const qs = all.filter((q) => subjOfQ(q) === s).sort((a, b) => (a.no % 1000) - (b.no % 1000) || a.no - b.no)
    const us: Unit[] = []
    for (let i = 0; i < qs.length; i += UNIT) us.push({ id: `${s}#${us.length}`, subject: s, idx: us.length, qs: qs.slice(i, i + UNIT) })
    if (us.length > 1 && us[us.length - 1].qs.length < UNIT / 2) {
      const last = us.pop()!
      us[us.length - 1].qs.push(...last.qs)
    }
    out[s] = us
  }
  return out
}

// ---- シンプルテキスト(過去問の正解から自動作成) ----
const NEG = /(誤っ|誤り|正しくない|でないもの|でないのは|ではないもの|ではないのは|含まれないもの|含まれないのは|ないものはどれ|ないのはどれ)/
type Fact = { key: string; stem: string; text: string; n: number; slot: number }
function buildFacts(all: R7Q[], subject: string): Fact[] {
  const map = new Map<string, Fact>()
  const add = (stem: string, text: string, slot: number) => {
    const key = text.replace(/\s/g, '')
    if (key.length < 4) return
    const f = map.get(key)
    if (f) f.n++
    else map.set(key, { key, stem, text, n: 1, slot })
  }
  for (const q of all) {
    if (subjOfQ(q) !== subject) continue
    const stem = q.q.replace(/\n/g, ' ')
    const slot = q.no % 1000
    if (NEG.test(stem)) q.choices.forEach((c, i) => i !== q.answer && add(stem, c, slot))
    else add(stem, q.choices[q.answer], slot)
  }
  return [...map.values()].sort((a, b) => b.n - a.n || a.slot - b.slot)
}

export default function Kanri({ store }: { store: Store }) {
  const [all, setAll] = useState<R7Q[] | null>(null)
  const [st, setSt] = useState<St>(loadSt)
  const [view, setView] = useState<{ name: 'home' } | { name: 'plan' } | { name: 'subject'; s: string } | { name: 'text'; s: string }>({ name: 'home' })
  const [play, setPlay] = useState<null | { title: string; list: R7Q[]; unit?: Unit; mission?: boolean; k: number }>(null)
  const [result, setResult] = useState<null | { ok: number; total: number; unit?: Unit; score?: number; pass?: boolean; mission?: boolean }>(null)
  const got = useRef(new Map<number, boolean>())

  useEffect(() => {
    import('../data/kokushi.json').then((m) => setAll(applyHelp((m.default as Raw[]).map(toQ))))
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(st))
    } catch {
      /* 保存できない環境では無視 */
    }
  }, [st])

  const units = useMemo(() => (all ? buildUnits(all) : null), [all])
  const T = dayNum()

  const subjStat = (s: string) => {
    const us = units?.[s] ?? []
    const qs = us.flatMap((u) => u.qs)
    return {
      units: us.length,
      passed: us.filter((u) => st.u[u.id]?.pass).length,
      mastered: qs.filter((q) => (st.q[q.no]?.b ?? 0) >= 3).length,
      total: qs.length,
    }
  }

  // 今日のやること
  const mission = useMemo(() => {
    if (!all || !units) return null
    const due = all.filter((q) => st.q[q.no] && st.q[q.no].d <= T).sort((a, b) => st.q[a.no].d - st.q[b.no].d).slice(0, 15)
    let best: Unit | null = null
    let bestRatio = 2
    for (const s of SUBJECTS) {
      const us = units[s]
      const nextU = us.find((u) => !st.u[u.id]?.pass)
      if (!nextU) continue
      const r = us.filter((u) => st.u[u.id]?.pass).length / us.length
      if (r < bestRatio) {
        bestRatio = r
        best = nextU
      }
    }
    return { due, unit: best }
  }, [all, units, st, T])

  const answerLog = (q: R7Q, ok: boolean) => {
    got.current.set(q.no, ok)
    setSt((s) => {
      const cur = s.q[q.no] ?? { b: 0, d: T, n: 0, w: 0 }
      const b = ok ? Math.min(cur.b + 1, 5) : 0
      return { ...s, q: { ...s.q, [q.no]: { b, d: T + (ok ? INTERVALS[b] : 1), n: cur.n + 1, w: cur.w + (ok ? 0 : 1) } }, log: { ...s.log, [T]: (s.log[T] ?? 0) + 1 } }
    })
  }

  const start = (title: string, list: R7Q[], extra: { unit?: Unit; mission?: boolean } = {}) => {
    got.current = new Map()
    setPlay({ title, list, k: Date.now(), ...extra })
  }
  const finish = (ok: number, total: number) => {
    const p = play!
    let r: NonNullable<typeof result> = { ok, total, mission: p.mission }
    if (p.unit) {
      const u = p.unit
      const right = u.qs.filter((q) => got.current.get(q.no) === true).length
      const score = right / u.qs.length
      const pass = score >= PASS
      r = { ...r, unit: u, score, pass }
      setSt((s) => {
        const cur = s.u[u.id] ?? { best: 0, pass: false, tries: 0 }
        return { ...s, u: { ...s.u, [u.id]: { best: Math.max(cur.best, score), pass: cur.pass || pass, tries: cur.tries + 1 } } }
      })
    }
    setSt((s) => ({ ...s, hist: [...(s.hist ?? []), { t: Date.now(), title: p.title, unit: p.unit ? `${p.unit.subject} 第${p.unit.idx + 1}ユニット` : undefined, ok, total, pass: r.pass }].slice(-300) }))
    if (p.mission) setSt((s) => ({ ...s, done: { ...s.done, [T]: true } }))
    setPlay(null)
    setResult(r)
  }

  const streak = useMemo(() => {
    let n = 0
    for (let d = st.done[T] ? T : T - 1; st.done[d] || (st.log[d] ?? 0) >= 5; d--) n++
    return n
  }, [st, T])
  const examDays = st.exam ? Math.ceil((new Date(st.exam + 'T00:00:00').getTime() - Date.now()) / 864e5) : null

  if (!all || !units) return <div className="flex h-full items-center justify-center text-slate-300">読み込み中…</div>

  if (play)
    return (
      <PlayerMC
        key={play.k}
        title={'国試 ' + play.title}
        list={play.list}
        store={store}
        onAnswer={answerLog}
        onExit={() => setPlay(null)}
        onDone={finish}
      />
    )

  if (result)
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="anim-pop text-6xl">{result.unit ? (result.pass ? '🎖️' : '🔁') : '🎉'}</div>
        <h2 className="mt-3 text-xl font-black">{result.unit ? (result.pass ? 'ユニット修了!' : 'あと少し。もう一度') : result.mission ? '今日のやること 完了!' : '終了!'}</h2>
        <div className="mt-3 text-5xl font-black">
          {result.ok}
          <span className="text-xl text-slate-300"> / {result.total}</span>
        </div>
        {result.unit && (
          <p className="mt-3 text-sm text-slate-200">
            {result.unit.subject} 第{result.unit.idx + 1}ユニット:正答率 {Math.round((result.score ?? 0) * 100)}%
            <br />
            {result.pass ? '合格ライン(80%)をクリア。次のユニットに進めます。' : '合格ライン(80%)に届かなかったので、同じユニットがもう一度出ます。間違えた問題は明日また出ます。'}
          </p>
        )}
        <p className="mt-3 text-xs text-slate-400">間違えた問題は明日、正解した問題は3日後・1週間後…と間をあけて復習に出ます。</p>
        <button onClick={() => setResult(null)} className="card-btn mt-8 w-full max-w-xs rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
          ホームへ
        </button>
      </div>
    )

  if (view.name === 'text') return <TextView all={all} s={view.s} onBack={() => setView({ name: 'subject', s: view.s })} />

  if (view.name === 'subject') {
    const s = view.s
    const us = units[s]
    const ss = subjStat(s)
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pb-2 safe-top">
          <div className="flex items-center gap-2">
            <button aria-label="戻る" onClick={() => setView({ name: 'home' })} className="card-btn rounded-xl bg-white/10 p-2">
              <ChevronLeft size={20} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-black">
                {ICON[s]} {s}
              </h1>
              <div className="text-[11px] text-slate-300">
                修了 {ss.passed}/{ss.units}ユニット ・ 定着 {ss.mastered}/{ss.total}問
              </div>
            </div>
          </div>
          <button onClick={() => setView({ name: 'text', s })} className="card-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-sm font-black">
            <BookText size={16} /> {s}のシンプルテキスト(国試まとめ)
          </button>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-8 safe-bottom">
          {us.map((u, i) => {
            const us2 = st.u[u.id]
            const locked = i > 0 && !st.u[us[i - 1].id]?.pass
            return (
              <button
                key={u.id}
                disabled={locked}
                onClick={() => start(`${s} 第${i + 1}ユニット`, shuffle(u.qs), { unit: u })}
                className={`card-btn flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${us2?.pass ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/15 bg-white/5'} ${locked ? 'opacity-40' : ''}`}
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-black ${us2?.pass ? 'bg-emerald-400 text-[#04231a]' : 'bg-black/30'}`}>{us2?.pass ? '✓' : locked ? '🔒' : i + 1}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">第{i + 1}ユニット({u.qs.length}問)</div>
                  <div className="text-[11px] text-slate-300">{us2 ? `最高 ${Math.round(us2.best * 100)}% ・ ${us2.tries}回挑戦` : locked ? '前のユニットを修了すると開きます' : '未挑戦'}</div>
                </div>
                {!locked && <Play size={18} />}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const allDone0 = !mission?.unit && (mission?.due.length ?? 0) === 0
  if (view.name === 'plan') {
    const due = mission?.due ?? []
    const bySubj = SUBJECTS.map((x) => [x, due.filter((q) => subjOfQ(q) === x).length] as const).filter(([, n]) => n > 0)
    const tomorrow = all.filter((q) => st.q[q.no] && st.q[q.no].d === T + 1).length
    const days = Array.from({ length: 7 }, (_, i) => T - 6 + i)
    const mx = Math.max(1, ...days.map((d) => st.log[d] ?? 0))
    const totalU = SUBJECTS.reduce((a, x) => a + units[x].length, 0)
    const passedU = SUBJECTS.reduce((a, x) => a + subjStat(x).passed, 0)
    const seen = Object.keys(st.q).length
    const hist = [...(st.hist ?? [])].reverse().slice(0, 30)
    const fmt = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
    const nu = mission?.unit
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 pb-2 safe-top">
          <div className="flex items-center gap-2">
            <button aria-label="戻る" onClick={() => setView({ name: 'home' })} className="card-btn rounded-xl bg-white/10 p-2"><ChevronLeft size={20} /></button>
            <h1 className="text-lg font-black">🔁 今日の復習:経過と計画</h1>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
          <h2 className="mb-2 text-sm font-bold text-orange-300">▼ ここまでの経過</h2>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <Tile icon={<Flame size={14} />} label="連続日数" value={`${streak}日`} />
            <Tile icon={<Target size={14} />} label="修了ユニット" value={`${passedU}/${totalU}`} />
            <Tile icon={<CalendarDays size={14} />} label="解いた問題" value={`${seen}/${all.length}`} />
          </div>
          <div className="mt-3 rounded-2xl border border-white/15 bg-white/5 p-3">
            <div className="mb-1 text-[11px] text-slate-300">直近7日の解答数</div>
            <div className="flex h-16 items-end gap-1.5">
              {days.map((d) => (
                <div key={d} className="flex flex-1 flex-col items-center justify-end">
                  <div className="w-full rounded-t bg-orange-400" style={{ height: `${((st.log[d] ?? 0) / mx) * 100}%`, minHeight: (st.log[d] ?? 0) ? 3 : 0 }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-1.5 text-center text-[9px] text-slate-400">
              {days.map((d) => (<span key={d} className="flex-1">{new Date(d * 864e5).getUTCMonth() + 1}/{new Date(d * 864e5).getUTCDate()}<br />{st.log[d] ?? 0}</span>))}
            </div>
          </div>

          <h2 className="mb-2 mt-5 text-sm font-bold text-orange-300">▼ いつ何をやったか</h2>
          {hist.length === 0 && <p className="rounded-xl bg-black/20 p-3 text-[13px] text-slate-300">まだ記録がありません。今日のやることを終えると、ここに残ります。</p>}
          <div className="space-y-1.5">
            {hist.map((h, i) => (
              <div key={i} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[13px]">
                <span className="w-24 shrink-0 text-[11px] text-slate-400">{fmt(h.t)}</span>
                <span className="min-w-0 flex-1 truncate">{h.unit ?? h.title}{h.unit && h.pass ? ' ✓修了' : ''}</span>
                <span className="font-black">{h.ok}/{h.total}</span>
              </div>
            ))}
          </div>

          <h2 className="mb-2 mt-5 text-sm font-bold text-orange-300">▼ 今日やること</h2>
          <div className="rounded-2xl border border-orange-400/40 bg-orange-500/10 p-3 text-[13px] leading-relaxed">
            <div><b>復習 {due.length}問</b>{bySubj.length ? '(' + bySubj.map(([x, n]) => `${x}${n}`).join('・') + ')' : '(期限の来た問題はなし)'}</div>
            <div className="mt-1"><b>新しい範囲</b> {nu ? `${nu.subject} 第${nu.idx + 1}ユニット(${nu.qs.length}問)` : 'すべて修了'}</div>
            <div className="mt-1 text-[11px] text-slate-300">あす復習に来る予定:{tomorrow}問</div>
          </div>
          <button
            disabled={allDone0}
            onClick={() => {
              const list = [...shuffle(due)]
              if (nu) list.push(...shuffle(nu.qs.filter((q) => !list.some((x) => x.no === q.no))))
              start('今日のやること', list, { unit: nu ?? undefined, mission: true })
            }}
            className="card-btn mt-3 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 py-4 text-lg font-black text-[#2b1400] disabled:opacity-50"
          >
            {st.done[T] ? 'もう一度はじめる ▶' : 'はじめる ▶'}
          </button>
        </div>
      </div>
    )
  }

  // ---- ホーム ----
  const weak = all.filter((q) => (st.q[q.no]?.w ?? 0) > 0 && (st.q[q.no]?.b ?? 0) < 3)
  const nDue = mission?.due.length ?? 0
  const nextU = mission?.unit
  const todayN = st.log[T] ?? 0
  const allDone = !nextU && nDue === 0
  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 pb-10 safe-top safe-bottom">
      <a href="../index.html" className="card-btn mb-2 inline-flex w-fit items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 no-underline">
        <ArrowLeft size={14} /> TOPへ
      </a>
      <h1 className="text-2xl font-black">📚 学習管理(国試)</h1>
      <p className="text-[11px] text-slate-300">国家試験の過去問(第29〜34回)で、全科目・全期間を毎日管理します</p>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <Tile icon={<Flame size={14} />} label="連続日数" value={`${streak}日`} />
        <Tile icon={<CalendarDays size={14} />} label="今日の解答" value={`${todayN}問`} />
        <Tile icon={<Target size={14} />} label="国試まで" value={examDays === null ? '未設定' : examDays >= 0 ? `${examDays}日` : '終了'} />
      </div>
      <label className="mt-2 flex items-center gap-2 text-[11px] text-slate-300">
        国試の日付
        <input type="date" value={st.exam} onChange={(e) => setSt((s) => ({ ...s, exam: e.target.value }))} className="rounded-lg border border-white/20 bg-black/30 px-2 py-1 text-xs text-slate-100" style={{ userSelect: 'text' }} />
      </label>

      {/* 今日のやること */}
      <button
        disabled={allDone}
        onClick={() => setView({ name: 'plan' })}
        className="card-btn mt-4 w-full rounded-3xl bg-gradient-to-r from-orange-500 to-amber-400 p-5 text-left text-[#2b1400] shadow-lg disabled:opacity-50"
      >
        <div className="text-xs font-bold">{st.done[T] ? '✅ 今日は完了(もう一度やってもOK)' : '▼ ボタンを押すだけ'}</div>
        <div className="text-2xl font-black">今日のやること</div>
        <div className="mt-1 text-[13px] font-bold">
          {allDone ? '全ユニット修了!あとは弱点復習を' : `復習 ${nDue}問` + (nextU ? ` + 新:${nextU.subject} 第${nextU.idx + 1}ユニット(${nextU.qs.length}問)` : '')}
        </div>
      </button>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          disabled={!weak.length}
          onClick={() => start('弱点つぶし', shuffle(weak).slice(0, 15))}
          className="card-btn rounded-2xl border border-red-400/40 bg-red-500/15 py-3 text-sm font-black disabled:opacity-40"
        >
          🔥 弱点つぶし({weak.length})
        </button>
        <button onClick={() => setView({ name: 'text', s: '' })} className="card-btn rounded-2xl border border-indigo-300/40 bg-indigo-500/20 py-3 text-sm font-black">
          📖 シンプルテキスト
        </button>
      </div>

      <h2 className="mb-2 mt-5 text-sm font-bold text-orange-300">▼ 科目ごとの進み具合(全10科目)</h2>
      <div className="grid gap-2">
        {SUBJECTS.map((s) => {
          const x = subjStat(s)
          return (
            <button key={s} onClick={() => setView({ name: 'subject', s })} className="card-btn flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 text-left">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/30 text-2xl">{ICON[s]}</div>
              <div className="min-w-0 flex-1">
                <div className="font-extrabold">{s}</div>
                <div className="text-[11px] text-slate-300">
                  修了 {x.passed}/{x.units}ユニット ・ 定着 {x.mastered}/{x.total}問
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                  <div className="h-full bg-orange-400" style={{ width: `${(x.passed / Math.max(x.units, 1)) * 100}%` }} />
                </div>
              </div>
            </button>
          )
        })}
      </div>
      <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
        ※ ユニット=過去問を同じ分野ごとに10問ずつ区切ったもの。正答率80%で修了、届かなければ同じユニットをもう一度。
        <br />※ 記録はこの端末の中だけに保存されます。
      </p>
    </div>
  )
}

function Tile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/30 py-2">
      <div className="flex items-center justify-center gap-1 text-[10px] text-slate-300">
        {icon}
        {label}
      </div>
      <div className="text-base font-extrabold">{value}</div>
    </div>
  )
}

// ---- シンプルテキスト:過去問の「正しい内容」を、よく出る順にまとめる ----
function TextView({ all, s: s0, onBack }: { all: R7Q[]; s: string; onBack: () => void }) {
  const [s, setS] = useState(s0 || SUBJECTS[0])
  const [kw, setKw] = useState('')
  const [sheet, setSheet] = useState(true)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const facts = useMemo(() => buildFacts(all, s), [all, s])
  const shown = useMemo(() => {
    const k = kw.trim()
    return (k ? facts.filter((f) => (f.text + f.stem).includes(k)) : facts).slice(0, 300)
  }, [facts, kw])
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <h1 className="flex-1 text-lg font-black">📖 シンプルテキスト</h1>
          <button
            onClick={() => {
              setSheet(!sheet)
              setOpen(new Set())
            }}
            className={`card-btn flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black ${sheet ? 'bg-red-600' : 'bg-white/10'}`}
          >
            {sheet ? <EyeOff size={14} /> : <Eye size={14} />}赤シート{sheet ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
          {SUBJECTS.map((x) => (
            <button key={x} onClick={() => setS(x)} className={`card-btn shrink-0 rounded-full px-3 py-1.5 ${s === x ? 'bg-indigo-500' : 'bg-white/10'}`}>
              {ICON[x]} {x}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3">
          <Search size={16} className="text-slate-400" />
          <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="キーワード検索" className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-500" style={{ userSelect: 'text' }} />
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">国試の過去問(第29〜34回)の「正しい内容」を自動でまとめたものです。よく出る順。×数字=過去6回での出題数。解説文は書いていません。</p>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-8 safe-bottom">
        {shown.map((f) => {
          const hide = sheet && !open.has(f.key)
          return (
            <div key={f.key} className="rounded-2xl border border-white/15 bg-white/5 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                {f.n > 1 && <span className="rounded-md bg-red-600 px-1.5 py-0.5 font-black text-white">×{f.n}回出題</span>}
                <span className="line-clamp-2">{f.stem}</span>
              </div>
              <button
                onClick={() => setOpen((o) => new Set(o).add(f.key))}
                className={`w-full rounded-lg px-2 py-1.5 text-left text-[15px] font-bold leading-relaxed ${hide ? 'bg-red-600/90 text-transparent' : 'bg-emerald-500/15 text-emerald-100'}`}
              >
                {f.text}
              </button>
            </div>
          )
        })}
        {!shown.length && <p className="py-8 text-center text-sm text-slate-400">該当なし</p>}
      </div>
    </div>
  )
}
