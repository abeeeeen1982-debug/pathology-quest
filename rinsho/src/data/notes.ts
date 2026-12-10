// 出典: 臨床医学総論2 中間試験概要(令和8年12月14日)

export const TRENDS: { title: string; body: string }[] = [
  {
    title: '試験形式:4択35問・40分',
    body: '2点問題5問+3点問題30問(100点満点)。1問あたり約1分強なので、迷う問題は後回し。試験終了後の答え合わせは行わず、次の章に進む。授業開始5分後に試験開始なので遅刻しないこと。',
  },
  {
    title: '第5章 局所の診察②(14問中11問が試験ポイントから)',
    body: '病的胸郭(樽状胸・鳩胸・漏斗胸・扁平胸)/肺肝境界の上昇・下降/声音振盪の減弱・増強/異常ラ音と疾患/虫垂炎の圧痛点(マックバーネー点・ランツ点)/腹膜刺激症状/グル音/四肢の変形(4問:RAの手の変形、スワンネック・ボタン穴、上肢の罹患神経と疾患)。',
  },
  {
    title: '第6章 神経系の診察(11問中7問)',
    body: 'デルマトーム/手袋靴下型感覚障害/粘膜反射・皮膚反射/自律神経が遠心路の反射(対光反射)/上肢・下肢の病的反射(名称)/伝音性・感音性難聴のウェーバー法とリンネ法/髄膜刺激症状。',
  },
  {
    title: '第7章 運動機能検査①(10問中7問)',
    body: '麻痺分布(単・対・四肢・片麻痺)/上位・下位運動ニューロン障害/錐体路・錐体外路障害/ALSの4大陰性症状/振戦と疾患/アテトーゼ・バリスムス・ジストニー・ミオクローヌス(2問)。',
  },
]

export type Shoutest = { kai: number; marks: string; memo: string }
export const SHOUTEST: Shoutest[] = []

export type PastRow = { range: string; answers: string; points: string }
export type PastExam = { title: string; rows: PastRow[] }
export const PAST_EXAMS: PastExam[] = []
