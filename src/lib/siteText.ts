// Website wording.
// The original words live in public/site-text.json (BtB App reads the same file to fill its boxes).
// Anything changed in BtB App > Settings > Website > Website wording is saved in bookingConfig.siteText
// and used instead. Tokens: {town} {phone} {email} {address} {deposit}.
import { Fragment, type ReactNode, createElement } from 'react'
import siteTextFile from '../../public/site-text.json'
import { fillTokens, type BookingConfig } from './btb'

type Field = { key: string; default: string }
const DEFAULTS: Record<string, string> = {}
for (const s of siteTextFile.sections) for (const f of s.fields as Field[]) DEFAULTS[f.key] = f.default

export type T = (key: string) => string
export type TRich = (key: string, townClass?: string) => ReactNode

export function makeText(cfg: BookingConfig | undefined, town: string) {
  const saved = (cfg?.siteText || {}) as Record<string, string>
  const raw = (key: string) => {
    const v = saved[key]
    return typeof v === 'string' && v.trim() ? v : DEFAULTS[key] ?? ''
  }
  const place = town || 'Hawke’s Bay'
  const t: T = (key) => fillTokens(raw(key).replace(/\{town\}/g, place), cfg || {})
  // Same as t, but {town} is wrapped in a span (e.g. big and teal)
  const tRich: TRich = (key, townClass = 'town-hl') => {
    const parts = fillTokens(raw(key), cfg || {}).split('{town}')
    return parts.map((p, i) =>
      createElement(Fragment, { key: i }, p, i < parts.length - 1 ? createElement('span', { className: townClass }, place) : null),
    )
  }
  return { t, tRich }
}
