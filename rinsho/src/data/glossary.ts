export type Entry = { terms: string[]; body: string }
export const GLOSSARY: Entry[] = []
export const GLOSS_RE = /(?!)/g
export const entryOf = (_term: string): Entry | undefined => undefined
export const entryIndex = (_term: string): number | undefined => undefined
