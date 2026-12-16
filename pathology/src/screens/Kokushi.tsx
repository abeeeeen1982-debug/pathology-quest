import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, Search } from 'lucide-react'
import { PlayerMC } from './Original'
import type { R7Q } from '../data/original'
import { applyHelp } from '../data/kokushiHelp'
import { shuffle } from '../lib/store'
import type { useSave } from '../lib/store'
import MyNote from '../lib/MyNote'

type Store = ReturnType<typeof useSave>
type Raw = [number, number, string, string[], number]
const NUM = ['①', '②', '③', '④']
const EXAMS = [29, 30, 31, 32, 33, 34]
// 科目は問題番号から自動で振り分け(試験回により±1〜3問ずれることがあります)
const SUBJECTS = ['医療概論', '衛生・公衆衛生', '関係法規', '解剖学', '生理学', '病理学概論', '臨床医学', '東洋医学概論', '経絡経穴概論', '東洋医学臨床論'] as const
const subjOf = (n: number): string =>
  n <= 4 ? SUBJECTS[0] : n <= 10 ? SUBJECTS[1] : n <= 14 ? SUBJECTS[2] : n <= 23 ? SUBJECTS[3] : n <= 32 ? SUBJECTS[4] : n <= 38 ? SUBJECTS[5] : n <= 90 ? SUBJECTS[6] : n <= 108 ? SUBJECTS[7] : n <= 126 ? SUBJECTS[8] : SUBJECTS[9]
// 学年×シーズン(出題範囲の「から〜まで」に使う)
const SEASONS = ['1年 前期中間', '1年 前期期末', '1年 後期中間', '1年 後期期末', '2年 前期中間', '2年 前期期末', '2年 後期中間', '2年 後期期末', '3年 前期中間', '3年 前期期末', '3年 後期中間', '3年 後期期末']
// 各科目をいつ習うか(初期値は一般的な目安。学校に合わせて下の設定で直せます)
const DEFAULT_SCHED: Record<string, [number, number]> = {
  医療概論: [0, 1], 衛生・公衆衛生: [2, 3], 関係法規: [4, 5], 解剖学: [0, 3], 生理学: [0, 3], 病理学概論: [6, 6],
  臨床医学: [4, 11], 東洋医学概論: [0, 3], 経絡経穴概論: [2, 7], 東洋医学臨床論: [6, 11],
}
const SKEY = 'kokushi-sched-v1'
const loadSched = (): Record<string, [number, number]> => {
  try {
    return { ...DEFAULT_SCHED, ...JSON.parse(localStorage.getItem(SKEY) || '{}') }
  } catch {
    return DEFAULT_SCHED
  }
}
type Range = { name: string; subs: string[] }
const RKEY = 'kokushi-ranges-v1'
const loadRanges = (): Range[] => {
  try {
    return JSON.parse(localStorage.getItem(RKEY) || '[]')
  } catch {
    return []
  }
}
const toQ = ([e, n, q, c, a]: Raw): R7Q => ({ no: e * 1000 + n, q, choices: c, answer: a, label: `第${e}回 問${n}` })

type Phase = { name: 'menu' } | { name: 'play'; list: R7Q[]; sim?: boolean; k: number } | { name: 'sheet'; list: R7Q[] } | { name: 'done'; ok: number; total: number }

const SIM = new URLSearchParams(location.search).get('sim')
const SIMS: Record<string, { subs: string[]; back: string; name: string }> = {
  p: { subs: ['病理学概論'], back: '../pathology/index.html', name: '病理学クエスト' },
  u: { subs: ['解剖学', '生理学'], back: '../undogaku/index.html', name: '運動学クエスト' },
  r: { subs: ['臨床医学'], back: '../rinsho/index.html', name: '臨床医学総論クエスト' },
}
const simCfg = SIM ? SIMS[SIM] : undefined

export default function Kokushi({ store, onBack }: { store: Store; onBack: () => void }) {
  const [all, setAll] = useState<R7Q[] | null>(null)
  const [phase, setPhase] = useState<Phase>({ name: 'menu' })
  const [exam, setExam] = useState(0)
  const [half, setHalf] = useState<'' | 'am' | 'pm'>('')
  const [kw, setKw] = useState('')
  const [subs, setSubs] = useState<string[]>([])
  const [from, setFrom] = useState(0)
  const [to, setTo] = useState(11)
  const [sched, setSched] = useState(loadSched)
  const inRange = (x: string) => sched[x][0] <= to && sched[x][1] >= from
  const setS = (x: string, i: 0 | 1, v: number) => {
    const n = { ...sched, [x]: (i ? [sched[x][0], v] : [v, sched[x][1]]) as [number, number] }
    setSched(n)
    localStorage.setItem(SKEY, JSON.stringify(n))
  }
  const useSubs = subs.length ? subs : from === 0 && to === 11 ? [] : (SUBJECTS as readonly string[]).filter(inRange)
  const [ranges, setRanges] = useState<Range[]>(loadRanges)
  const [cnt, setCnt] = useState(20)
  const [rand, setRand] = useState(true)

  useEffect(() => {
    import('../data/kokushi.json').then((m) => setAll(applyHelp((m.default as Raw[]).map(toQ))))
  }, [])
  const startSim = (a: R7Q[]) => setPhase({ name: 'play', k: Date.now(), sim: true, list: shuffle(a.filter((q) => simCfg!.subs.includes(subjOf(q.no % 1000)))).slice(0, 25) })
  const [simStarted, setSimStarted] = useState(false)
  useEffect(() => {
    if (simCfg && all && !simStarted) {
      setSimStarted(true)
      startSim(all)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all])

  const list = useMemo(() => {
    if (!all) return []
    const k = kw.trim()
    return all.filter((q) => {
      const n = q.no % 1000
      return (!exam || Math.floor(q.no / 1000) === exam) && (!half || (half === 'am' ? n <= 90 : n > 90)) && (!useSubs.length || useSubs.includes(subjOf(n))) && (!k || (q.q + q.choices.join('')).includes(k))
    })
  }, [all, exam, half, kw, subs, from, to, sched])
  const toggleSub = (x: string) => setSubs(subs.includes(x) ? subs.filter((y) => y !== x) : [...subs, x])
  const saveRange = () => {
    if (!subs.length) return alert('先に科目をえらんでください')
    const name = prompt('この範囲の名前(例:1年期末〜2年中間)')?.trim()
    if (!name) return
    const next = [...ranges.filter((r) => r.name !== name), { name, subs }]
    setRanges(next)
    localStorage.setItem(RKEY, JSON.stringify(next))
  }
  const delRange = (name: string) => {
    if (!confirm(`「${name}」を削除しますか?`)) return
    const next = ranges.filter((r) => r.name !== name)
    setRanges(next)
    localStorage.setItem(RKEY, JSON.stringify(next))
  }

  const pick = () => {
    const l = rand ? shuffle(list) : list
    return cnt ? l.slice(0, cnt) : l
  }

  if (phase.name === 'play')
    return <PlayerMC key={phase.k} title={phase.sim ? '国試 チャレンジ' : '国試 はり師・きゅう師 過去問'} limitSec={phase.sim ? 1800 : undefined} list={phase.list} store={store} onExit={() => (phase.sim ? (location.href = simCfg!.back) : setPhase({ name: 'menu' }))} onDone={(ok, total) => { if (phase.sim && SIM === 'p') store.update((s) => ({ ...s, examCount: s.examCount + 1, bestExam: Math.max(s.bestExam, ok) })); setPhase({ name: 'done', ok, total }) }} />
  if (phase.name === 'sheet') return <Sheet list={phase.list} onBack={() => setPhase({ name: 'menu' })} />
  if (phase.name === 'done')
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="anim-pop text-6xl">🎉</div>
        <h2 className="mt-3 text-xl font-black">{simCfg ? '国家試験チャレンジ 終了!' : '国試 過去問 終了!'}</h2>
        <div className="mt-3 text-5xl font-black">
          {phase.ok}
          <span className="text-xl text-slate-300"> / {phase.total}</span>
        </div>
        <div className="mt-8 grid w-full max-w-xs gap-2.5">
          {simCfg && all && (
            <button onClick={() => startSim(all)} className="card-btn rounded-2xl bg-sky-500 py-3.5 font-black text-[#04202e]">
              もう一度(新しい25問)
            </button>
          )}
          {simCfg && (
            <button onClick={() => (location.href = simCfg.back)} className="card-btn rounded-2xl bg-emerald-500 py-3.5 font-black text-[#04231a]">
              {simCfg.name}へ戻る
            </button>
          )}
          <button onClick={() => setPhase({ name: 'menu' })} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
            国家試験メニューへ
          </button>
          <button onClick={onBack} className="card-btn rounded-2xl border border-white/20 bg-white/5 py-3.5 font-bold">
            TOPへ
          </button>
        </div>
      </div>
    )

  const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button onClick={onClick} className={`card-btn rounded-full border px-3 py-1.5 text-xs font-bold ${on ? 'border-sky-400 bg-sky-500/25' : 'border-white/15 bg-white/5'}`}>
      {children}
    </button>
  )

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-black leading-tight">🏛️ 国家試験 過去問</h1>
            <div className="text-[11px] text-sky-300">はり師・きゅう師 第29〜34回(公益財団法人 東洋療法研修試験財団 公表)</div>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8 safe-bottom">
        {!all ? (
          <p className="mt-10 text-center text-slate-300">読み込み中…</p>
        ) : (
          <>
            <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
              <div className="mb-1.5 text-xs font-bold text-slate-300">試験回</div>
              <div className="flex flex-wrap gap-1.5">
                <Chip on={exam === 0} onClick={() => setExam(0)}>全回</Chip>
                {EXAMS.map((e) => (
                  <Chip key={e} on={exam === e} onClick={() => setExam(e)}>第{e}回</Chip>
                ))}
              </div>
              <div className="mb-1.5 mt-3 text-xs font-bold text-slate-300">出題範囲(学年・シーズン)</div>
              <div className="flex items-center gap-2 text-sm">
                <select value={from} onChange={(e) => { const v = +e.target.value; setFrom(v); if (v > to) setTo(v) }} className="min-w-0 flex-1 rounded-xl border border-white/20 bg-[#10243f] px-2 py-2 font-bold">
                  {SEASONS.map((x, i) => <option key={x} value={i}>{x}</option>)}
                </select>
                <span className="font-bold">〜</span>
                <select value={to} onChange={(e) => { const v = +e.target.value; setTo(v); if (v < from) setFrom(v) }} className="min-w-0 flex-1 rounded-xl border border-white/20 bg-[#10243f] px-2 py-2 font-bold">
                  {SEASONS.map((x, i) => <option key={x} value={i}>{x}</option>)}
                </select>
              </div>
              <div className="mt-1.5 text-[11.5px] leading-snug text-sky-200">
                {subs.length ? '下で科目を直接えらんでいるので、その科目で出題します。' : from === 0 && to === 11 ? '全期間(1年前期中間〜3年後期期末)=全科目' : '範囲の科目:' + (useSubs.join('・') || 'なし')}
              </div>
              <details className="mt-1.5 rounded-xl bg-black/20 px-3 py-2">
                <summary className="cursor-pointer text-xs font-bold text-slate-300">科目をいつ習うかの設定(学校に合わせて直す)</summary>
                <div className="mt-2 grid gap-1.5">
                  {SUBJECTS.map((x) => (
                    <div key={x} className="flex items-center gap-1.5 text-xs">
                      <span className="w-24 shrink-0 font-bold">{x}</span>
                      <select value={sched[x][0]} onChange={(e) => setS(x, 0, Math.min(+e.target.value, sched[x][1]))} className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#10243f] px-1 py-1">
                        {SEASONS.map((y, i) => <option key={y} value={i}>{y}</option>)}
                      </select>
                      <span>〜</span>
                      <select value={sched[x][1]} onChange={(e) => setS(x, 1, Math.max(+e.target.value, sched[x][0]))} className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#10243f] px-1 py-1">
                        {SEASONS.map((y, i) => <option key={y} value={i}>{y}</option>)}
                      </select>
                    </div>
                  ))}
                  <div className="text-[11px] text-slate-400">※初期値は目安です。病理学概論=2年 後期中間だけは確定。他は学校の時間割に合わせて変更してください(この端末に保存)。</div>
                </div>
              </details>
              <div className="mb-1.5 mt-3 text-xs font-bold text-slate-300">科目を直接えらぶ(複数可。未選択=上の範囲に従う)</div>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECTS.map((x) => (
                  <Chip key={x} on={subs.includes(x)} onClick={() => toggleSub(x)}>{x}</Chip>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {ranges.map((r) => (
                  <span key={r.name} className="flex items-center overflow-hidden rounded-full border border-amber-400/60 bg-amber-400/10 text-xs font-bold">
                    <button onClick={() => setSubs(r.subs)} className="px-3 py-1.5">⭐ {r.name}</button>
                    <button aria-label="削除" onClick={() => delRange(r.name)} className="border-l border-amber-400/40 px-2 py-1.5 text-slate-300">×</button>
                  </span>
                ))}
                <button onClick={saveRange} className="card-btn rounded-full border border-dashed border-white/30 px-3 py-1.5 text-xs font-bold text-slate-200">＋ この科目の組合せを範囲として保存</button>
              </div>
              <div className="mb-1.5 mt-3 text-xs font-bold text-slate-300">区分</div>
              <div className="flex flex-wrap gap-1.5">
                <Chip on={half === ''} onClick={() => setHalf('')}>すべて</Chip>
                <Chip on={half === 'am'} onClick={() => setHalf('am')}>午前(問1〜90)</Chip>
                <Chip on={half === 'pm'} onClick={() => setHalf('pm')}>午後(問91〜180)</Chip>
              </div>
              <div className="mb-1.5 mt-3 text-xs font-bold text-slate-300">キーワードで絞る(例:浮腫 / 吐血 / 梗塞)</div>
              <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-black/25 px-3 py-2">
                <Search size={16} className="text-slate-400" />
                <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="問題文・選択肢から検索" className="w-full bg-transparent text-sm outline-none" />
              </div>
              <div className="mb-1.5 mt-3 text-xs font-bold text-slate-300">出題数</div>
              <div className="flex flex-wrap gap-1.5">
                {[10, 20, 50, 0].map((c) => (
                  <Chip key={c} on={cnt === c} onClick={() => setCnt(c)}>{c ? `${c}問` : '全部'}</Chip>
                ))}
                <Chip on={rand} onClick={() => setRand(!rand)}>{rand ? 'シャッフル' : '番号順'}</Chip>
              </div>
            </div>
            <div className="mt-3 text-center text-sm font-bold">該当 {list.length} 問</div>
            <div className="mt-2 grid gap-2.5">
              <button disabled={!list.length} onClick={() => setPhase({ name: 'play', k: Date.now(), list: pick() })} className="card-btn flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-3.5 font-black text-[#04202e] disabled:opacity-40">
                普通に出題 <ArrowRight size={18} />
              </button>
              <button disabled={!list.length} onClick={() => setPhase({ name: 'sheet', list: pick() })} className="card-btn flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3.5 font-black disabled:opacity-40">
                縦スクロール(赤シート) <ArrowRight size={18} />
              </button>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
              図・写真・表を使う問題や、複数解答の問題は、画面で再現できないため除いています(全1,080問中 994問を収録)。文字化けしやすい一部の東洋医学の問題も除外しています。科目は問題番号からの自動振り分けのため、境目の1〜3問はずれることがあります。本番の問題文は必ず原典でも確認してください。
            </p>
          </>
        )}
      </div>
    </div>
  )
}

function Sheet({ list, onBack }: { list: R7Q[]; onBack: () => void }) {
  const [open, setOpen] = useState<Set<number>>(new Set())
  const [shown, setShown] = useState(30)
  const toggle = (id: number) => {
    const n = new Set(open)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    setOpen(n)
  }
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2">
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-lg font-black">縦スクロール(赤シート){list.length}問</h1>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-8 safe-bottom">
        {list.slice(0, shown).map((q) => {
          const sh = open.has(q.no)
          return (
            <div key={q.no} className="rounded-2xl border border-white/15 bg-white/5 p-3">
              <div className="whitespace-pre-line text-[13px] font-bold leading-relaxed">
                <span className="mr-1 text-sky-300">{q.label}</span>
                {q.q}
              </div>
              <div className="mt-2 grid gap-1">
                {q.choices.map((c, i) => (
                  <div key={i} className={`rounded-lg px-2.5 py-1.5 text-[13px] leading-snug ${sh && i === q.answer ? 'border border-emerald-400/60 bg-emerald-500/15 font-bold' : 'bg-black/20'}`}>
                    <span className="mr-1 text-slate-400">{NUM[i]}</span>
                    {c}
                  </div>
                ))}
              </div>
              <button onClick={() => toggle(q.no)} className={`card-btn mt-2 w-full rounded-xl p-2 text-left text-[13px] ${sh ? 'border border-emerald-400/40 bg-emerald-500/10' : 'bg-red-600 text-red-100'}`}>
                {sh ? <b>答え {NUM[q.answer]}</b> : 'タップで答えを表示'}
              </button>
              <MyNote subject="pathology" qid={`kn-${q.no}`} title={`国試 ${q.label} ${q.q}`} />
            </div>
          )
        })}
        {shown < list.length && (
          <button onClick={() => setShown(shown + 30)} className="card-btn w-full rounded-xl bg-white/10 py-3 font-bold">
            もっと見る({list.length - shown}問)
          </button>
        )}
      </div>
    </div>
  )
}
