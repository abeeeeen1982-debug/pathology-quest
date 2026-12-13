// 問題 → 構造マップの該当項目。ヒント(出る場所・キーワード)と、解説(テキストのポイント)に使う。
import { CHAPTERS, TRAPS_BY_TITLE, type TNode } from '../data/mapdata'

export type RefLine = { t: string; d?: string; w?: string; depth: number }
export type Ref = { path: string; keywords: string[]; lines: RefLine[] }

function flat(n: TNode, depth: number, out: RefLine[]) {
  out.push({ t: n.t, d: n.d, w: n.w, depth })
  n.c?.forEach((c) => flat(c, depth + 1, out))
}

function make(full: TNode[]): Ref {
  // いちばん細かい項目(子がない)だと、題名が答えになってしまうので、ひとつ上の項目を見せる
  const last = full[full.length - 1]
  const path = !last.c?.length && full.length > 1 ? full.slice(0, -1) : full
  const node = path[path.length - 1]
  const lines: RefLine[] = []
  flat(node, 0, lines)
  return { path: path.map((p) => p.t).join(' › '), keywords: (node.c ?? []).map((c) => c.t), lines }
}

// いちばん深い(いちばん具体的な)項目を探す
function find(key: 'qs' | 'kq', id: number): TNode[] | null {
  let best: TNode[] | null = null
  const walk = (n: TNode, path: TNode[]) => {
    const p = [...path, n]
    if (n[key]?.includes(id) && (!best || p.length >= best.length)) best = p
    n.c?.forEach((c) => walk(c, p))
  }
  CHAPTERS.forEach((ch) => ch.nodes.forEach((n) => walk(n, [])))
  return best
}

export const refByQ = (id: number): Ref | null => {
  const p = find('qs', id)
  return p ? make(p) : null
}
export const refByKq = (no: number): Ref | null => {
  const p = find('kq', no)
  return p ? make(p) : null
}
export const refByTrap = (id: number): Ref | null => {
  const title = Object.keys(TRAPS_BY_TITLE).find((t) => TRAPS_BY_TITLE[t].includes(id))
  if (!title) return null
  for (const ch of CHAPTERS) {
    const n = ch.nodes.find((x) => x.t === title)
    if (n) return make([n])
  }
  return null
}

// 項目名から探す(追加過去問用)
export const refByTitle = (title: string): Ref | null => {
  let best: TNode[] | null = null
  const walk = (n: TNode, path: TNode[]) => {
    const p = [...path, n]
    if (!best && n.t === title) best = p
    n.c?.forEach((c) => walk(c, p))
  }
  CHAPTERS.forEach((ch) => ch.nodes.forEach((n) => walk(n, [])))
  return best ? make(best) : null
}
