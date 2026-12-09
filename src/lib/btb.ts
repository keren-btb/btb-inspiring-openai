// ---------------------------------------------------------------------------
// Everything the website shows about prices, players, times, opening hours,
// contact details, rooms, reviews and FAQs comes from the BtB app (Supabase),
// read live in the visitor's browser. Nothing here is typed in by hand.
//
//   Settings > Games ................ game names, length, min/max players
//   Settings > Booking Config ....... opening hours, prices (pricing presets), deposit
//   Settings > Website > Business details .. phone, email, address, map, Facebook,
//                                            holiday hours, note under the hours
//   Settings > Website > Room pages / Reviews / FAQs
//
// Where the site lives is set when it's built (see vite.config.ts):
//   SITE_BASE  — the website's own folder, e.g. /test/new-site/ today, / after go-live
//   APP_BASE   — where the BtB app pages are (booking page, gift vouchers, wishlist)
//   SITE_URL   — the public address, used for Google and Facebook link previews
// ---------------------------------------------------------------------------

// Website build version — shown in the page source as <meta name="btb-site-version">. Bump it with every change.
export const SITE_VERSION = '2.0.8' // 2.0.8: all website wording can be changed in BtB App > Website wording (originals in site-text.json); 2.0.7: photos (logo, top picture, VR, brain buzz, board games) come from BtB App > Website photos, else the built-in ones; 2.0.6: bigger logo hanging below the menu bar; menu bigger; town in fun font; 'how it works' text bigger; extras clickable, 'Grab a box' renamed, new 'We buy board games'; 2.0.5: Fredoka (fun font) for menu + buttons, bigger menu; headings in bright teal; bigger rooms intro with teal town + link to box escapes; teal strip bigger, clickable, 5th item (Google rating); 'Scroll to investigate' hint removed; 2.0.4: casual VR note moved under both price boxes (boxes side by side again); 2.0.3: teal border on the casual VR box; casual VR 'message us to check we're open' note (wording from Settings > Booking page text); 2.0.2: several casual VR games → lowest shown as "from"; 2.0.1: casual VR price from a non-bookable VR game in Settings > Games

export const SB_URL = 'https://dcksohetvlonijtcbjwe.supabase.co'
// Public (anon) key — the same one the booking page uses. Safe to be public.
export const SB_ANON =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRja3NvaGV0dmxvbmlqdGNiandlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA4NTQ1NzgsImV4cCI6MjA5NjQzMDU3OH0.M_oDB2e0upZUYZijNmigsmXtcKaAFx8iF-nn5FZUkzk'
const SB_HEADERS = { apikey: SB_ANON, Authorization: `Bearer ${SB_ANON}` }

export const APP_BASE: string = import.meta.env.VITE_APP_BASE || '/test/'
export const appPage = (file: string) => `${APP_BASE}${file}`
export const BOOKING_PAGE = appPage('booking_widget_demo.html')
export const bookingUrl = (gameId?: string, extra = '') =>
  `${BOOKING_PAGE}?embed=1${gameId ? `&game=${encodeURIComponent(gameId)}` : ''}${extra}`

// Public images bundled with the site (room photos etc.), resolved against SITE_BASE
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`

// ---------------------------------------------------------------------------
// Types (as stored by the BtB app)
// ---------------------------------------------------------------------------
export type Tier = { min: number; max: number; pp: number }
export type Game = {
  id: string
  name: string
  active?: boolean
  bookable?: boolean
  category?: string
  duration?: number
  minPlayers?: number | null
  maxPlayers?: number | null
  playTimeMin?: number | null
  playTimeMax?: number | null
  pricingType?: string
  pricingPresetId?: string
  hireable?: boolean
}
export type OpeningDay = { day: number; open: string | null; close?: string | null; label?: string }
export type Business = {
  phone?: string
  email?: string
  address1?: string
  address2?: string
  directions?: string
  mapUrl?: string
  facebookUrl?: string
  instagramUrl?: string
  holidayHours?: string
  hoursNote?: string
}
export type BookingConfig = {
  siteText?: Record<string, string>
  sitePhotos?: Partial<Record<'logo' | 'hero' | 'vr' | 'experience' | 'boardgames', string>>
  openingHours?: OpeningDay[]
  gamePriceTiers?: Record<string, Tier[]>
  gameFlatPrice?: Record<string, number>
  gamePerPersonPerHour?: Record<string, number>
  pricingPresets?: { id: string; type: string; tiers?: Tier[]; amount?: number; rate?: number }[]
  depositAmount?: number
  depositType?: string
  business?: Business
}
export type SiteRoomRow = {
  id: string
  name: string
  kicker: string | null
  story: string | null
  tip: string | null
  facts: { icon: string; label: string; value: string }[] | null
  good_for: string[] | null
  main_photo_url: string | null
  spoilers: { url: string; caption: string }[] | null
  book_label: string | null
  book_game_id: string | null
  call_label: string | null
}
export type Review = { reviewer_name: string; rating: number; review_text: string; review_date?: string | null; room?: string | null }
export type FaqRow = { question: string; answer: string; link_label: string | null; link_url: string | null }
export type ShopGame = { name: string; sell_price: number }

export type BtbData = {
  config: BookingConfig
  games: Game[]
  rooms: SiteRoomRow[]
  reviews: Review[]
  faqs: FaqRow[]
  text: BookingText
}

// Wording the owners edit in the BtB app (Settings > Booking page text)
export type BookingText = { vrCasual?: { title?: string; sub?: string } }

// ---------------------------------------------------------------------------
// Loading (one request per source, shared by every part of the page)
// ---------------------------------------------------------------------------
const get = (path: string) =>
  fetch(`${SB_URL}/rest/v1/${path}`, { headers: SB_HEADERS }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${path}: ${r.status}`))))

// Settings values are JSON text (sometimes JSON-encoded twice)
const parseSetting = (v: unknown) => {
  let x = v
  for (let i = 0; i < 2 && typeof x === 'string'; i++) {
    try { x = JSON.parse(x) } catch { break }
  }
  return x
}

let cache: Promise<BtbData> | null = null
export function loadBtbData(): Promise<BtbData> {
  if (cache) return cache
  cache = Promise.all([
    get('settings?select=key,value&key=in.(btb_booking_config,btb_games,btb_booking_text)'),
    get('rpc/public_site_rooms').catch(() => []),
    get('rpc/public_site_reviews').catch(() => []),
    get('rpc/public_site_faqs').catch(() => []),
  ]).then(([settings, rooms, reviews, faqs]) => {
    const byKey: Record<string, unknown> = {}
    for (const row of settings as { key: string; value: unknown }[]) byKey[row.key] = parseSetting(row.value)
    const config = (byKey.btb_booking_config as BookingConfig) || {}
    const games = Array.isArray(byKey.btb_games) ? (byKey.btb_games as Game[]) : []
    const text = (byKey.btb_booking_text as BookingText) || {}
    return { config, games, rooms: rooms || [], reviews: reviews || [], faqs: faqs || [], text }
  })
  cache.catch(() => { cache = null }) // allow a retry on the next call
  return cache
}

export const loadBoardGames = (): Promise<ShopGame[]> => get('rpc/public_board_games')

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------
export const money = (n: number) => {
  const v = Math.round((Number(n) || 0) * 100) / 100
  return '$' + (Number.isInteger(v) ? String(v) : v.toFixed(2))
}
const dash = '–'

export const telHref = (phone?: string) => (phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined)

const preset = (cfg: BookingConfig, g: Game) => (cfg.pricingPresets || []).find((p) => p.id === g.pricingPresetId)
export const tiersFor = (cfg: BookingConfig, g: Game): Tier[] =>
  (cfg.gamePriceTiers || {})[g.id] || preset(cfg, g)?.tiers || []

export type GameFacts = { time?: string; timeShort?: string; players?: string; price?: string; priceShort?: string; fromPP?: number }

// Time, players and price for a game, worked out from Settings > Games and the pricing settings
export function gameFacts(cfg: BookingConfig, g?: Game): GameFacts {
  if (!g) return {}
  const f: GameFacts = {}
  const lo = g.playTimeMin, hi = g.playTimeMax
  if (lo && hi && lo !== hi) { f.time = `${lo}${dash}${hi} minutes`; f.timeShort = `${lo}${dash}${hi} min` }
  else if (g.duration) { f.time = `${g.duration} minutes`; f.timeShort = `${g.duration} min` }
  const mn = Number(g.minPlayers) || 0, mx = Number(g.maxPlayers) || 0
  if (mn && mx) f.players = mx >= 50 ? `${mn}+` : mn === mx ? `${mn}` : `${mn}${dash}${mx}`
  else if (mx) f.players = `Up to ${mx}`
  const type = g.pricingType || 'per_person_tiered'
  if (type === 'per_hour_flat') {
    const p = (cfg.gameFlatPrice || {})[g.id] ?? preset(cfg, g)?.amount
    if (p != null) { f.price = `${money(p)} per session`; f.priceShort = money(p) }
  } else if (type === 'per_person_per_hour') {
    const r = (cfg.gamePerPersonPerHour || {})[g.id] ?? preset(cfg, g)?.rate
    if (r != null) { f.price = `${money(r)} per person per hour`; f.priceShort = `${money(r)} pp/hr` }
  } else {
    const tiers = tiersFor(cfg, g).filter((t) => (!mx || t.min <= mx) && (!mn || t.max >= mn))
    if (tiers.length) {
      const low = Math.min(...tiers.map((t) => t.pp))
      f.fromPP = low
      f.priceShort = `${money(low)} pp`
      // e.g. "$35 per person ($52.50 pp for 2 players)"
      const others = tiers.filter((t) => t.pp !== low).map((t) => `${money(t.pp)} pp for ${t.min === t.max ? t.min : `${t.min}${dash}${t.max}`} players`)
      f.price = `${money(low)} per person${others.length ? ` (${others.join(', ')})` : ''}`
    }
  }
  return f
}

const ampm = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  const ap = h >= 12 ? 'pm' : 'am'
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${ap}`
}
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Opening hours rows from Settings > Booking Config, joining days in a row with the same hours
// (e.g. "Tuesday – Friday  3:15 pm – 8:30 pm"). Starts the week on Monday.
export function openingRows(cfg: BookingConfig): { days: string; hours: string }[] {
  const list = cfg.openingHours || []
  const order = [1, 2, 3, 4, 5, 6, 0]
  const rows: { from: number; to: number; hours: string }[] = []
  for (const d of order) {
    const oh = list.find((x) => x.day === d)
    if (!oh || !oh.open) continue
    const hours = `${ampm(oh.open)} ${dash} ${oh.close ? ampm(oh.close) : 'late'}`
    const last = rows[rows.length - 1]
    if (last && last.hours === hours && order.indexOf(last.to) === order.indexOf(d) - 1) last.to = d
    else rows.push({ from: d, to: d, hours })
  }
  return rows.map((r) => ({ days: r.from === r.to ? DAY[r.from] : `${DAY[r.from]} ${dash} ${DAY[r.to]}`, hours: r.hours }))
}

// Text placeholders that can be used in FAQ answers and room pages, filled from the app:
//   {phone} {email} {address} {deposit}
export function fillTokens(text: string, cfg: BookingConfig) {
  const b = cfg.business || {}
  const address = [b.address1, b.address2].filter(Boolean).join(', ')
  const map: Record<string, string> = {
    phone: b.phone || '',
    email: b.email || '',
    address,
    deposit: cfg.depositAmount != null ? money(cfg.depositAmount) : '',
  }
  return text.replace(/\{(phone|email|address|deposit)\}/g, (_, k: string) => map[k] || '')
}
