import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, BookText, CalendarDays, ChevronLeft, Flame, Layers, Play, Target } from 'lucide-react'
import { PlayerMC } from './Original'
import type { R7Q } from '../data/original'
import { applyHelp } from '../data/kokushiHelp'
import SimpleText from './SimpleText'
import { QUESTIONS as PQ } from '../data/questions'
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

// ---- シンプルテキスト(構造マップ) ----
// 病理学概論は、これまでの構造マップをそのまま使う。他の科目は、国試の過去問(正しい内容)を系統ごとの木にして同じ形で見せる。
const NEG = /(誤っ|誤り|正しくない|でないもの|でないのは|ではないもの|ではないのは|含まれないもの|含まれないのは|ないものはどれ|ないのはどれ)/
const BODY: [string, RegExp][] = [
  ['🦴 骨・関節', /骨|関節|靭帯|椎|頭蓋|縫合|軟骨/],
  ['💪 筋・運動', /筋|腱|収縮|反射/],
  ['🧠 神経・脳', /神経|脳|脊髄|髄|視床|睡眠|脳波/],
  ['❤️ 循環', /心臓|心筋|血管|動脈|静脈|血圧|冠状|リンパ|心拍|刺激伝導/],
  ['🫁 呼吸', /肺|呼吸|気管|喉頭|横隔膜|鼻腔|酸素|胸郭/],
  ['🍽️ 消化・栄養・代謝', /胃|腸|肝|膵|胆|食道|消化|唾液|口腔|栄養|糖質|脂質|ビタミン|代謝|吸収/],
  ['🚽 腎・泌尿・生殖', /腎|尿|膀胱|卵巣|子宮|精巣|性周期|生殖|前立腺|月経|妊娠/],
  ['🧪 ホルモン', /ホルモン|甲状腺|副腎|下垂体|インスリン|膵島|プロラクチン|バソプレシン/],
  ['👁️ 感覚器・皮膚', /眼|視覚|聴覚|味覚|耳|嗅|皮膚|網膜|痛覚|感覚/],
  ['🩸 血液・免疫', /血液|赤血球|白血球|血漿|血小板|免疫|抗体|リンパ球|アレルギー/],
  ['🔬 細胞・体液・体温', /細胞|DNA|RNA|体温|体液|浸透圧|pH|恒常性/],
]
const RULES: Record<string, [string, RegExp][]> = {
  解剖学: BODY,
  生理学: BODY,
  臨床医学: [...BODY, ['🦠 感染症・腫瘍', /感染|ウイルス|細菌|癌|腫瘍|結核|肝炎/], ['🩺 診察・症候', /症状|徴候|診察|検査|所見|疾患|症候群|障害/]],
  医療概論: [['⚖️ 倫理・権利', /倫理|権利|同意|インフォームド|プライバシ|守秘/], ['🏥 医療・福祉制度', /医療|福祉|介護|保険|制度|法/], ['📜 歴史・人物', /歴史|年|創始|提唱/], ['🌿 健康・疾病観', /健康|疾病|QOL|生活習慣|ヘルス/]],
  '衛生・公衆衛生': [['🦠 感染症・予防', /感染|予防|ワクチン|接種|消毒|疫学/], ['📊 統計・疫学', /統計|率|死亡|出生|疫学|調査/], ['🏭 環境・労働・食品', /環境|労働|食品|公害|水|空気|騒音|職業/], ['👶 母子・成人・精神', /母子|妊産|乳児|高齢|精神|成人|学校/]],
  関係法規: [['📘 あはき法(免許・業務)', /あん摩|はり師|きゅう師|免許|業務|施術|広告|届出|施術所/], ['👨‍⚕️ 医師法・医療法', /医師|医療法|病院|診療|薬|保健師|医療/], ['⚠️ 罰則・その他', /罰|処分|取消|違反|条|法/]],
  東洋医学概論: [['☯️ 陰陽五行', /陰陽|五行|相生|相克|五臓|五色|五味/], ['🫀 蔵象(五臓六腑)', /肝|心|脾|肺|腎|胆|小腸|胃|大腸|膀胱|三焦|臓|腑/], ['💧 気血津液', /気|血|津液|精|営|衛/], ['🧭 病因・病機', /病因|病機|外邪|風|寒|暑|湿|燥|火|七情|内傷/], ['👀 診察・証・治則', /診|脈|舌|弁証|証|治則|望|聞|問|切/]],
  経絡経穴概論: [['🛤️ 経絡・奇経八脈', /経絡|奇経|督脈|任脈|衝脈|帯脈|経脈|流注/], ['📍 経穴の部位(取穴)', /部位|取穴|穴|経穴|横指|骨度/], ['⭐ 要穴(五行穴・原穴など)', /要穴|原穴|郄|絡穴|募|兪|五行|井|栄|輸|経|合|八会|交会/]],
  東洋医学臨床論: [['📍 治療の基本・原則', /治療|原則|適応|効果|目的|方法|方針|手技/], ['🪡 はり(刺鍼)', /はり|鍼|刺鍼|置鍼|雀啄|旋撚|寸|刺入|抜鍼/], ['🔥 きゅう(灸)', /きゅう|灸|艾|温灸|施灸|透熱|知熱/], ['⚠️ 安全・感染・事故', /禁忌|消毒|感染|副作用|事故|折鍼|気胸|滅菌|衛生|過誤/], ['🩺 症状別の治療', /痛|症|病|麻痺|障害|こり|炎|症候群/]],
}
const topicOf = (subj: string, text: string): string => {
  for (const [name, re] of RULES[subj] ?? []) if (re.test(text)) return name
  return '📦 総論・その他'
}
type Node = { key: string; t: string; stem: string; note?: string; neg: boolean; kq: number[]; topic: string }
function buildMap(all: R7Q[], subject: string): { topic: string; nodes: Node[]; n: number }[] {
  const map = new Map<string, Node>()
  const add = (q: R7Q, text: string, neg: boolean) => {
    const key = text.replace(/\s/g, '')
    if (key.length < 4) return
    const cur = map.get(key)
    if (cur) {
      if (!cur.kq.includes(q.no)) cur.kq.push(q.no)
      if (!cur.note && q.note) cur.note = q.note
    } else map.set(key, { key, t: text, stem: q.q.replace(/\n/g, ' '), note: q.note, neg, kq: [q.no], topic: topicOf(subject, q.q + text) })
  }
  for (const q of all) {
    if (subjOfQ(q) !== subject) continue
    if (NEG.test(q.q)) q.choices.forEach((c, i) => i !== q.answer && add(q, c, true))
    else add(q, q.choices[q.answer], false)
  }
  const by = new Map<string, Node[]>()
  for (const nd of map.values()) by.set(nd.topic, [...(by.get(nd.topic) ?? []), nd])
  return [...by.entries()]
    .map(([topic, nodes]) => ({ topic, nodes: nodes.sort((a, b) => b.kq.length - a.kq.length), n: nodes.reduce((a, x) => a + x.kq.length, 0) }))
    .sort((a, b) => b.n - a.n)
}

function AutoMap({ all, s, onBack, onSolve }: { all: R7Q[]; s: string; onBack: () => void; onSolve: (ids: number[], title: string) => void }) {
  const [deep, setDeep] = useState(false)
  const groups = useMemo(() => buildMap(all, s), [all, s])
  const body = useRef<HTMLDivElement>(null)
  const jump = (i: number) => (body.current?.querySelector(`#g-${i}`) as HTMLElement | null)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2"><ChevronLeft size={20} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-black leading-tight">{ICON[s]} {s}:シンプルテキスト</h1>
            <div className="text-[11px] text-emerald-300">全体の構造マップ(🔥=国試で何回出たか)</div>
          </div>
          <button onClick={() => setDeep(!deep)} className={`card-btn flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black ${deep ? 'bg-sky-500 text-[#04202e]' : 'bg-emerald-500 text-[#04231a]'}`}>
            <Layers size={14} />{deep ? 'くわしく' : 'ざっくり'}
          </button>
        </div>
      </div>
      <div ref={body} className="flex-1 overflow-y-auto px-4 pb-10 safe-bottom">
        <div className="mb-4 rounded-2xl border border-white/15 bg-white/5 p-3">
          <div className="mb-2 text-xs font-black text-emerald-300">▼ {s}の全体の流れ(タップでその分野へ)</div>
          <div className="space-y-1">
            {groups.map((g, i) => (
              <button key={g.topic} onClick={() => jump(i)} className="card-btn flex w-full items-center justify-between rounded-xl bg-black/25 px-3 py-2 text-left">
                <span className="text-sm font-black">{g.topic}</span>
                <span className="text-[11px] text-slate-300">{g.nodes.length}項目・出題{g.n}回</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-400">国試の過去問(第29〜34回)の「正しい内容」を、分野ごとにまとめた構造マップです。分野分けはキーワードによる自動分類のため、少しずれる項目があります。</p>
        </div>
        {groups.map((g, i) => (
          <section key={g.topic} id={`g-${i}`} className="mb-5 scroll-mt-2">
            <div className="rounded-2xl bg-gradient-to-r from-[#12305a] to-[#0d2547] p-3">
              <div className="text-[11px] text-emerald-300">{s} ・ 出題{g.n}回</div>
              <div className="text-base font-black">{g.topic}</div>
            </div>
            <div className="mt-2 -ml-3">
              {g.nodes.map((n) => (
                <div key={n.key} className="relative ml-3 border-l-2 border-emerald-400 pl-3">
                  <div className="my-1.5 rounded-xl bg-white/5 px-2.5 py-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                      <span className="text-[14px] font-bold">{n.t}</span>
                      {n.kq.length > 1 && <span className="rounded bg-red-600 px-1.5 py-px text-[10px] font-black">🔥{n.kq.length}回</span>}
                    </div>
                    {deep && (
                      <>
                        {n.note && <div className="mt-0.5 text-[13px] leading-relaxed text-slate-200">{n.note}</div>}
                        <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">出題された問い:{n.stem.length > 70 ? n.stem.slice(0, 70) + '…' : n.stem}</div>
                        {n.neg && <div className="mt-1 rounded-md bg-red-500/15 px-2 py-1 text-[12px] font-bold leading-relaxed text-red-200">⚠ 「誤っているもの」を選ぶ問題で出た、正しい内容です。</div>}
                      </>
                    )}
                    <button onClick={() => onSolve(n.kq, `国試:${n.t.slice(0, 18)}`)} className="card-btn mt-2 flex min-h-[36px] w-full items-center justify-center rounded-lg bg-sky-500 px-1 py-1.5 text-[13px] font-black text-[#04202e]">
                      🏛 国家試験({n.kq.length}問)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function MapPicker({ onPick, onBack }: { onPick: (s: string) => void; onBack: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 safe-top">
        <div className="flex items-center gap-2">
          <button aria-label="戻る" onClick={onBack} className="card-btn rounded-xl bg-white/10 p-2"><ChevronLeft size={20} /></button>
          <h1 className="text-lg font-black">📖 シンプルテキスト</h1>
        </div>
        <p className="mt-1 text-[11px] text-slate-300">科目をえらぶと、全体の構造マップが開きます</p>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-8 safe-bottom">
        {SUBJECTS.map((x) => (
          <button key={x} onClick={() => onPick(x)} className="card-btn flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 text-left">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/30 text-2xl">{ICON[x]}</div>
            <div className="font-extrabold">{x}</div>
            {x === '病理学概論' && <span className="ml-auto rounded-md bg-emerald-500/30 px-2 py-0.5 text-[10px] font-black text-emerald-200">先生用の詳しい版</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Kanri({ store }: { store: Store }) {
  const [all, setAll] = useState<R7Q[] | null>(null)
  const [st, setSt] = useState<St>(loadSt)
  const [view, setView] = useState<{ name: 'home' } | { name: 'plan' } | { name: 'subject'; s: string } | { name: 'text'; s: string; from?: 'plan' }>({ name: 'home' })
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
    if (q.no < 1000) return // 病理クエストの例題は、復習の記録には入れない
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
          もどる
        </button>
      </div>
    )

  if (view.name === 'text') {
    if (!view.s) return <MapPicker onPick={(x) => setView({ name: 'text', s: x })} onBack={() => setView({ name: 'home' })} />
    const back = () => setView(view.from === 'plan' ? { name: 'plan' } : { name: 'subject', s: view.s })
    if (view.s === '病理学概論')
      return (
        <SimpleText
          onClose={back}
          onSolve={(ids, title, kind) => {
            // kq=国試の問題番号、それ以外は病理クエストの例題・ひっかけ問題
            const list: R7Q[] =
              kind === 'kq'
                ? ids.map((id) => all.find((q) => q.no === id)).filter((q): q is R7Q => !!q)
                : ids.map((id) => PQ.find((q) => q.id === id)).filter((q): q is NonNullable<typeof q> => !!q).map((q) => ({ no: q.id, q: q.q, choices: [...q.choices], answer: q.answer, note: q.explain, label: `病理 問${q.id}` }))
            if (list.length) start(title, list)
          }}
        />
      )
    return <AutoMap all={all} s={view.s} onBack={back} onSolve={(ids, title) => start(title, ids.map((id) => all.find((q) => q.no === id)).filter((q): q is R7Q => !!q))} />
  }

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

          <h2 className="mb-2 mt-5 text-sm font-bold text-orange-300">▼ 学科(タップでシンプルテキスト)</h2>
          <div className="grid grid-cols-2 gap-2">
            {SUBJECTS.map((x) => {
              const ss = subjStat(x)
              const dn = due.filter((q) => subjOfQ(q) === x).length
              return (
                <button key={x} onClick={() => setView({ name: 'text', s: x, from: 'plan' })} className="card-btn flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 p-2.5 text-left">
                  <span className="text-xl">{ICON[x]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-extrabold">{x}</span>
                    <span className="block text-[10px] text-slate-300">修了{ss.passed}/{ss.units}{dn ? ` ・復習${dn}` : ''}</span>
                  </span>
                </button>
              )
            })}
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
