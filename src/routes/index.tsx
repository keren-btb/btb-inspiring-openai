import { createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Facebook,
  Gamepad2,
  MapPin,
  Menu,
  MessageSquareText,
  Phone,
  Puzzle,
  ShieldCheck,
  ShoppingBag,
  Star,
  Handshake,
  Ticket,
  Users,
  X,
  MessageCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RoomFile, type RoomInfo } from '../components/RoomFile'
import { Faq, type FaqItem } from '../components/Faq'
import { CrackTheCode } from '../components/CrackTheCode'
import { BoardGamesSection } from '../components/BoardGames'
import { ReviewScroller, averageRating } from '../components/Reviews'
import { ContactCard } from '../components/Contact'
import { MiniTicket, type TicketInfo } from '../components/MiniTicket'
import { useBtb } from '../lib/useBtb'
import {
  BOOKING_PAGE,
  asset,
  bookingUrl,
  fillTokens,
  gameFacts,
  money,
  openingRows,
  telHref,
  type BtbData,
  type Game,
  type SiteRoomRow,
} from '../lib/btb'

export const Route = createFileRoute('/')({
  component: HomePage,
})

// ---------------------------------------------------------------------------
// LOOK ONLY: which part of the page each room sits in, its colour and its bundled photo.
// The words, facts, prices, players and times all come from the BtB app.
// A room added in Settings > Website > Room pages that isn't listed here still shows
// (in the escape rooms part, in teal, with its uploaded photo).
// ---------------------------------------------------------------------------
type Layout = { section: 'rooms' | 'portable'; accent: string; photo?: string; stamp: string }
const LAYOUT: Record<string, Layout> = {
  sherlock: { section: 'rooms', accent: '#d05238', photo: '/images/sherlock.webp', stamp: 'Open now' },
  christmas: { section: 'rooms', accent: '#55715c', photo: '/images/christmas.webp', stamp: 'Designed & built by us' },
  gregg: { section: 'portable', accent: '#b78b3d', photo: '/images/gregg.webp', stamp: 'Play at BtB' },
  cube: { section: 'portable', accent: '#07a3b3', photo: '/images/the-cube.webp', stamp: 'Play at BtB' },
  pirates: { section: 'portable', accent: '#c75539', photo: '/images/pirates-cove.webp', stamp: 'At BtB or your place' },
}
const layoutFor = (id: string): Layout => LAYOUT[id] ?? { section: 'rooms', accent: '#07a3b3', stamp: 'Open now' }

type Fact = RoomInfo['facts'][number]
type IconKey = Fact['icon']
const FACT_ICONS = new Set<IconKey>(['time', 'players', 'price', 'level', 'place'])
const placeholderSpoilers = [{ caption: 'Spoiler photo 1' }, { caption: 'Spoiler photo 2' }, { caption: 'Spoiler photo 3' }]

// A room as the page needs it: content from Room pages + Time/Players/Price from its game
type SiteRoom = RoomInfo & { layout: Layout; game?: Game; description: string; cardMeta: { icon: IconKey; text: string }[] }

function buildRooms(d: BtbData): SiteRoom[] {
  return d.rooms.map((r: SiteRoomRow) => {
    const layout = layoutFor(r.id)
    const game = r.book_game_id ? d.games.find((g) => g.id === r.book_game_id) : undefined
    const gf = gameFacts(d.config, game)
    const story = fillTokens(r.story || '', d.config).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    const typed = (r.facts || []).filter((f): f is Fact => !!f && FACT_ICONS.has(f.icon as IconKey)) as Fact[]
    // Linked to a game: Time, Players and Price are worked out from the app, typed ones are ignored
    const auto: Fact[] = game
      ? [
          ...(gf.time ? [{ icon: 'time' as const, label: 'Time', value: gf.time }] : []),
          ...(gf.players ? [{ icon: 'players' as const, label: 'Players', value: gf.players }] : []),
          ...(gf.price ? [{ icon: 'price' as const, label: 'Price', value: gf.price }] : []),
        ]
      : []
    const facts = game ? [...auto, ...typed.filter((f) => !['time', 'players', 'price'].includes(f.icon))] : typed
    const factOf = (k: IconKey) => facts.find((f) => f.icon === k)?.value
    const cardMeta: { icon: IconKey; text: string }[] = []
    const time = gf.timeShort || factOf('time')
    if (time) cardMeta.push({ icon: 'time', text: time })
    const players = gf.players || factOf('players')
    if (players) cardMeta.push({ icon: 'players', text: `${players} players` })
    const price = gf.priceShort || factOf('price')
    if (price) cardMeta.push({ icon: 'price', text: price })
    else if (factOf('place')) cardMeta.push({ icon: 'place', text: factOf('place')! })
    return {
      id: r.id,
      name: r.name,
      kicker: r.kicker || '',
      image: r.main_photo_url || (layout.photo ? asset(layout.photo) : asset('/images/hero-room.webp')),
      accent: layout.accent,
      story,
      description: story[0] || '',
      tip: r.tip ? fillTokens(r.tip, d.config) : undefined,
      facts,
      goodFor: r.good_for || [],
      spoilers: (r.spoilers || []).length ? r.spoilers!.map((s) => ({ src: s.url, caption: s.caption })) : placeholderSpoilers,
      book: r.book_label ? { label: r.book_label, gameId: r.book_game_id || undefined } : undefined,
      call: !r.book_label && r.call_label ? r.call_label : undefined,
      layout,
      game,
      cardMeta,
    }
  })
}

const META_ICON = { time: Clock3, players: Users, price: Ticket, level: Puzzle, place: MapPin }

// ---------------------------------------------------------------------------
// Smooth scrolling that keeps going until the target stops moving (images and the
// booking page can change height while we scroll), and stops if the visitor scrolls.
// ---------------------------------------------------------------------------
const navBottom = () => Math.round(document.querySelector('.site-nav')?.getBoundingClientRect().bottom ?? 0)
let stopScroll: (() => void) | null = null
function scrollToY(target: () => number) {
  stopScroll?.()
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const go = (smooth: boolean) => window.scrollTo({ top: Math.max(0, target()), behavior: smooth && !reduce ? 'smooth' : 'auto' })
  go(true)
  let last = target(), ticks = 0
  const timer = window.setInterval(() => {
    const now = target()
    ticks++
    if (Math.abs(now - last) > 4) { last = now; go(true) }
    else if (ticks > 6 && Math.abs(window.scrollY - Math.max(0, now)) > 4 && ticks % 4 === 0) go(false)
    if (ticks > 16) stop()
  }, 150)
  const stop = () => {
    window.clearInterval(timer)
    ;['wheel', 'touchstart', 'keydown'].forEach((ev) => window.removeEventListener(ev, stop))
    stopScroll = null
  }
  ;['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, stop, { passive: true }))
  stopScroll = stop
}
const pageY = (el: Element) => el.getBoundingClientRect().top + window.scrollY
const scrollToEl = (el: Element | null) => { if (el) scrollToY(() => pageY(el) - navBottom() - 12) }

function RoomCard({ room, onMore, onBook, onCall, tel }: { room: SiteRoom; onMore: () => void; onBook: () => void; onCall: () => void; tel?: string }) {
  const inBox = room.layout.section === 'portable'
  return (
    <article className="room-card" style={{ '--room-accent': room.accent } as React.CSSProperties}>
      <button type="button" className="room-image-wrap" onClick={onMore} aria-label={`More about ${room.name}`}>
        <img src={room.image} alt={`${room.name}${inBox ? ' escape room in a box' : ' escape room'}`} />
        <span className="more-chip">{inBox ? 'More about this game' : 'More about this room'}</span>
        <span className="open-stamp">{room.layout.stamp}</span>
      </button>
      <div className="room-card-body">
        <p>{room.kicker}</p>
        <h3>{room.name}</h3>
        {room.cardMeta.length > 0 && (
          <div className="room-meta">
            {room.cardMeta.map((m) => {
              const I = META_ICON[m.icon]
              return <span key={m.icon}><I size={15} /> {m.text}</span>
            })}
          </div>
        )}
        <p className="room-description">{room.description}</p>
        {room.book ? (
          <button type="button" onClick={onBook}>{room.book.label} <ArrowRight size={17} /></button>
        ) : room.call ? (
          tel ? <a className="card-link" href={tel}>{room.call} <ArrowRight size={17} /></a>
              : <button type="button" onClick={onCall}>{room.call} <ArrowRight size={17} /></button>
        ) : null}
      </div>
    </article>
  )
}

function HomePage() {
  const { data, failed } = useBtb()
  const biz = data?.config.business || {}
  const phone = biz.phone
  const tel = telHref(phone)

  const rooms = useMemo(() => (data ? buildRooms(data) : []), [data])
  const roomsById = useMemo(() => Object.fromEntries(rooms.map((r) => [r.id, r])), [rooms])
  const mainRooms = rooms.filter((r) => r.layout.section === 'rooms')
  const boxRooms = rooms.filter((r) => r.layout.section === 'portable')

  // Figures for the stats strip, hero and footer, from the rooms' games
  const roomGames = rooms.map((r) => r.game).filter(Boolean) as Game[]
  const stats = useMemo(() => {
    if (!data || !roomGames.length) return null
    const inHouse = mainRooms.map((r) => r.game).filter(Boolean) as Game[]
    const base = inHouse.length ? inHouse : roomGames
    const durations = [...new Set(base.map((g) => g.duration).filter(Boolean))] as number[]
    const mins = base.map((g) => Number(g.minPlayers)).filter(Boolean)
    const maxs = base.map((g) => Number(g.maxPlayers)).filter(Boolean)
    const pps = roomGames.map((g) => gameFacts(data.config, g).fromPP).filter((x): x is number => x != null)
    return {
      duration: durations.length ? (durations.length === 1 ? `${durations[0]}` : `${Math.min(...durations)}–${Math.max(...durations)}`) : null,
      players: mins.length && maxs.length ? `${Math.min(...mins)}–${Math.max(...maxs)}` : null,
      fromPP: pps.length ? Math.min(...pps) : null,
    }
  }, [data, rooms])

  // VR (Settings > Games, category VR):
  //   by the hour = the VR game that can be booked online (e.g. VR Hour)
  //   casual      = an active VR game that is NOT booked online and NOT hired out (e.g. VR casual ride)
  const vrGames = (data?.games || []).filter((g) => g.category === 'vr' && g.active !== false)
  const vrGame = vrGames.find((g) => g.bookable !== false && !g.hireable)
  // Several casual VR games (e.g. $10 and $15 rides) → the website shows the lowest as "from $10"
  const vrCasualAll = vrGames.filter((g) => g.bookable === false && !g.hireable)
  const vrPrice = data && vrGame ? gameFacts(data.config, vrGame).priceShort : undefined
  const casualPPs = data ? vrCasualAll.map((g) => gameFacts(data.config, g).fromPP).filter((x): x is number => x != null) : []
  const vrCasual = vrCasualAll[0]
  const vrCasualFacts = data && vrCasual ? gameFacts(data.config, vrCasual) : undefined
  const vrCasualPrice = casualPPs.length ? Math.min(...casualPPs) : undefined

  const reviews = data?.reviews || []
  const rating = averageRating(reviews)
  const heroQuote = reviews[0]?.review_text.split(/(?<=[.!?])\s/)[0]

  const faqItems: FaqItem[] = useMemo(
    () =>
      (data?.faqs || []).map((f) => {
        const plain = fillTokens(f.answer, data!.config)
        const url = f.link_url && /^(https?:\/\/|\/|tel:|mailto:)/i.test(f.link_url) ? f.link_url : null
        return {
          q: f.question,
          plain,
          a: url ? (
            <>{plain} <a href={url} {...(/^https?:/i.test(url) ? { target: '_blank', rel: 'noreferrer' } : {})}>{f.link_label || 'Find out more'}</a></>
          ) : plain,
        }
      }),
    [data],
  )
  const hours = data ? openingRows(data.config) : []
  const town = biz.address2 || ''

  const [menuOpen, setMenuOpen] = useState(false)
  const [widgetSrc, setWidgetSrc] = useState(bookingUrl())
  const [widgetHeight, setWidgetHeight] = useState(900)
  const [openRoom, setOpenRoom] = useState<string | null>(null)
  const [contactOpen, setContactOpen] = useState(false)
  const [ticket, setTicket] = useState<TicketInfo | null>(null)
  const ticketRef = useRef<TicketInfo | null>(null)
  const bookBtn = useRef<HTMLButtonElement>(null)
  const bookBtnMobile = useRef<HTMLButtonElement>(null)

  // Every so often the Book button does a little wiggle, hop or spin to catch the eye
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const moves = ['nb-wiggle', 'nb-hop', 'nb-spin', 'nb-pulse', 'nb-tilt', 'nb-shake']
    let timer = 0, lastMove = ''
    const next = () => { timer = window.setTimeout(play, 6000 + Math.random() * 12000) }
    const play = () => {
      const btn = [bookBtnMobile.current, bookBtn.current].find((b) => b && b.offsetParent !== null)
      if (btn && document.visibilityState === 'visible' && !btn.matches(':hover') && document.activeElement !== btn) {
        let m = moves[Math.floor(Math.random() * moves.length)]
        if (m === lastMove) m = moves[(moves.indexOf(m) + 1) % moves.length]
        lastMove = m
        btn.classList.add(m)
        const done = () => { btn.classList.remove(m); btn.removeEventListener('animationend', done) }
        btn.addEventListener('animationend', done)
        window.setTimeout(done, 2000)
      }
      next()
    }
    timer = window.setTimeout(play, 3500)
    return () => window.clearTimeout(timer)
  }, [])

  // Room pages live at #room-<id> so they can be linked to and Back closes them
  useEffect(() => {
    const sync = () => {
      const m = window.location.hash.match(/^#room-([a-z0-9_-]+)$/)
      setOpenRoom(m ? m[1] : null)
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const openedHere = useRef(false)
  const showRoom = (id: string) => { openedHere.current = true; window.location.hash = `room-${id}` }
  const closeRoom = useCallback(() => {
    if (window.location.hash.startsWith('#room-')) {
      if (openedHere.current) window.history.back()
      else window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    openedHere.current = false
    setOpenRoom(null)
  }, [])

  useEffect(() => {
    document.documentElement.style.scrollPaddingTop = `${navBottom() + 12}px`
  }, [])

  // Messages from the booking page: its height (so it never needs its own scrollbar),
  // where to scroll when it moves to the next step, and the customer's ticket so far.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || typeof d !== 'object') return
      const frame = document.getElementById('booking-frame') as HTMLIFrameElement | null
      if (!frame || e.source !== frame.contentWindow) return
      if (d.type === 'btb-ticket' && d.state) {
        ticketRef.current = { ...d.state, top: d.ticketTop, bottom: d.ticketBottom }
        setTicket(ticketRef.current)
      }
      if (d.type === 'btb-widget-height' && typeof d.height === 'number') setWidgetHeight(Math.max(480, Math.ceil(d.height)))
      if (d.type === 'btb-widget-scroll' && typeof d.top === 'number') {
        const h = typeof d.height === 'number' ? d.height : 0
        const tk = ticketRef.current
        const ticketGap = tk && tk.active && d.top > tk.bottom ? 66 : 0
        scrollToY(() =>
          d.block === 'center'
            ? pageY(frame) + d.top + h / 2 - (window.innerHeight + navBottom() + ticketGap) / 2
            : pageY(frame) + d.top - navBottom() - ticketGap - 12,
        )
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  // In-page links (#rooms etc.) scroll smoothly and land just below the menu
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.('a[href^="#"]')
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return
      const id = a.getAttribute('href')!.slice(1)
      if (!id || id.startsWith('room-')) return
      const el = id === 'top' ? document.body : document.getElementById(id)
      if (!el) return
      e.preventDefault()
      if (id === 'top') scrollToY(() => 0)
      else scrollToEl(el)
      history.replaceState(null, '', `#${id}`)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  const goToBooking = () => scrollToEl(document.getElementById('book'))
  // "Book" buttons open the booking page straight on that game
  const bookGame = (gameId?: string) => {
    const next = bookingUrl(gameId)
    setWidgetSrc(next === widgetSrc ? `${next}&t=${Date.now()}` : next)
    goToBooking()
  }
  const openMessageForm = () => {
    setContactOpen(false)
    setWidgetSrc(bookingUrl(undefined, `&contact=1&t=${Date.now()}`))
    goToBooking()
  }

  const loadingNote = failed
    ? 'We can’t load this just now. Please try again in a few minutes.'
    : 'Loading…'

  return (
    <main>
      <nav className="site-nav" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="Beyond the Box home">
          <img src={asset('/images/btb-logo.webp')} alt="Beyond the Box Escape Rooms" width="720" height="322" />
        </a>

        <button ref={bookBtnMobile} className="nav-book nav-book-mobile" type="button" onClick={() => { setMenuOpen(false); goToBooking() }}>
          <span className="nav-book-shine" aria-hidden="true" />
          <span className="nav-book-text">Book</span> <Ticket className="nav-book-ticket" size={15} />
        </button>

        <button className="menu-toggle" type="button" aria-label="Toggle menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <a href="#rooms" onClick={() => setMenuOpen(false)}>Rooms</a>
          <a href="#portable" onClick={() => setMenuOpen(false)}>Escape room in a box</a>
          <a href="#vr" onClick={() => setMenuOpen(false)}>VR chairs</a>
          <a href="#boardgames" onClick={() => setMenuOpen(false)}>Board games</a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>FAQs</a>
          <a href="#visit" onClick={() => setMenuOpen(false)}>Visit</a>
          <button type="button" className="nav-contact" onClick={() => { setMenuOpen(false); setContactOpen(true) }}>Contact us</button>
          <button ref={bookBtn} className="nav-book" type="button" onClick={() => { setMenuOpen(false); goToBooking() }}>
            <span className="nav-book-shine" aria-hidden="true" />
            <span className="nav-book-text">Book now</span> <Ticket className="nav-book-ticket" size={17} />
          </button>
        </div>
      </nav>

      <header className="hero" id="top">
        <div className="hero-photo" aria-hidden="true" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />

        <div className="hero-content">
          <div className="eyebrow reveal reveal-1"><span /> Hawke’s Bay’s home of curious minds</div>
          <h1 className="reveal reveal-2">Step inside.<em>Think beyond.</em></h1>
          <p className="hero-copy reveal reveal-3">
            Escape rooms built and run right here in {town || 'Hawke’s Bay'}. Friendly for first-timers, and a real challenge for experienced players.
          </p>
          <div className="hero-actions reveal reveal-4">
            <button className="button primary" type="button" onClick={goToBooking}>Choose your adventure <ArrowRight size={19} /></button>
            <a className="text-link" href="#rooms">Explore the rooms <ChevronRight size={18} /></a>
          </div>
        </div>

        {rating && (
          <div className="hero-proof reveal reveal-4">
            <div className="proof-score">
              <strong>{rating}</strong>
              <span className="stars" aria-label={`${rating} out of 5 stars`}>
                {[0, 1, 2, 3, 4].map((s) => <Star key={s} size={13} fill="currentColor" />)}
              </span>
            </div>
            {heroQuote && <p>“{heroQuote}”</p>}
            <small>Google reviews</small>
          </div>
        )}

      </header>

      <section className={`intro-strip${rating ? ' five' : stats?.fromPP != null ? ' five' : ''}`} aria-label="Experience details">
        <a href="#rooms"><Clock3 /><span>{stats?.duration ? <><strong>{stats.duration}</strong> minute adventures</> : <strong>Escape rooms</strong>}</span></a>
        <a href="#book"><Users /><span>{stats?.players ? <><strong>{stats.players}</strong> players</> : <strong>Groups welcome</strong>}</span></a>
        <a href="#visit"><MapPin /><span><strong>{town || 'Hawke’s Bay'}</strong>{town ? ' Hawke’s Bay' : ''}</span></a>
        <a href="#experience"><Puzzle /><span><strong>Local</strong> owned & run</span></a>
        {rating ? (
          <a href="#reviews"><Star /><span><strong>{rating} ★</strong> Google reviews</span></a>
        ) : stats?.fromPP != null ? (
          <a href="#book"><Ticket /><span><strong>From {money(stats.fromPP)}</strong> per person</span></a>
        ) : null}
      </section>

      <section className="rooms-section" id="rooms">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><span /> Case files</p>
            <h2>Pick your<br /><em>whole-room escape.</em></h2>
          </div>
          <p>Our rooms are set up and run by us here in <span className="town-hl">{town || 'Hawke’s Bay'}</span>, including Saving Christmas, which we designed and built from scratch. Expect hands-on puzzles, plenty of “aha!” moments and a friendly game master looking after you. Or <a href="#portable" className="intro-link">scroll down for our excellent escape rooms in a box</a>.</p>
        </div>
        {!data && <p className="bg-note">{loadingNote}</p>}
        <div className={`room-grid${mainRooms.length === 2 ? ' two' : ''}`}>
          {mainRooms.map((r) => (
            <RoomCard key={r.id} room={r} tel={tel} onMore={() => showRoom(r.id)} onBook={() => bookGame(r.book?.gameId)} onCall={() => setContactOpen(true)} />
          ))}
        </div>
      </section>

      <section className="rooms-section portable-section" id="portable">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><span /> Escape rooms in a box</p>
            <h2>Real escape rooms.<br /><em>Packed in a box.</em></h2>
          </div>
          <p>These are proper escape rooms, with a story, locks to crack and the clock ticking. The whole game just happens to fit inside a box or chest. Play them here at Beyond the Box, and some can come to your place too.</p>
        </div>
        <div className="room-grid">
          {boxRooms.map((r) => (
            <RoomCard key={r.id} room={r} tel={tel} onMore={() => showRoom(r.id)} onBook={() => bookGame(r.book?.gameId)} onCall={() => setContactOpen(true)} />
          ))}
        </div>
      </section>

      <CrackTheCode />

      <section className="vr-section" id="vr">
        <div className="vr-copy">
          <p className="eyebrow light"><span /> Virtual reality</p>
          <h2>Strap in.<br /><em>Hold on.</em></h2>
          <p className="lead">Climb into one of our VR chairs and get lost in another world. A quick thrill on its own, or the perfect add-on before or after your escape room.</p>
          <img className="vr-photo" src={asset('/images/vr-chairs.webp')} alt="Two people riding the VR chairs" />
        </div>
        <div className="vr-prices">
          {vrCasual && (vrCasualPrice != null || vrCasualFacts?.priceShort) && (
            <div className="vr-price">
              <Gamepad2 />
              <small>Casual</small>
              <strong>{vrCasualPrice != null ? `from ${money(vrCasualPrice)}` : vrCasualFacts!.priceShort}</strong>
              <span>{vrCasualPrice != null ? 'per person, per ride' : 'per ride'}</span>
            </div>
          )}
          {vrPrice && (
            <div className="vr-price featured">
              <Clock3 />
              <small>By the hour</small>
              <strong>{vrPrice}</strong>
              <span>unlimited rides for your group</span>
            </div>
          )}
          {vrCasual && (
            <div className="vr-casual-note">
              <MessageCircle size={20} />
              <p>{data?.text?.vrCasual?.sub || 'Not booking a full hour? Drop us a message and we’ll let you know if we can fit you in for a shorter session.'}</p>
              <button type="button" className="vr-note-btn" onClick={() => setContactOpen(true)}>Message us</button>
            </div>
          )}
          {vrGame ? (
            <button className="button cream" type="button" onClick={() => bookGame(vrGame.id)}>Book {vrGame.name} <Ticket size={18} /></button>
          ) : tel ? (
            <a className="button cream" href={tel}>Call to book VR <Phone size={18} /></a>
          ) : null}
        </div>
      </section>

      <BoardGamesSection phone={phone} />

      <section className="experience-section" id="experience">
        <div className="experience-photo">
          <img src={asset('/images/experience.webp')} alt="Players enjoying a Beyond the Box experience" />
          <div className="photo-note">
            <Puzzle size={20} />
            <span><strong>Locally run</strong>Local rooms. Friendly faces.</span>
          </div>
        </div>
        <div className="experience-copy">
          <p className="eyebrow light"><span /> More than padlocks</p>
          <h2>A proper<br /><em>brain buzz.</em></h2>
          <p className="lead">The best escape rooms make time disappear. For one hour, the phones go away, the team clicks into gear and every small discovery feels enormous.</p>
          <div className="experience-list">
            <div><span>01</span><p><strong>Gather your crew</strong>Friends, whānau, colleagues or a very confident date.</p></div>
            <div><span>02</span><p><strong>Follow the story</strong>Search, connect, experiment and ask for a hint if you need one.</p></div>
            <div><span>03</span><p><strong>Beat the clock</strong>Make your escape—or leave with a very good story either way.</p></div>
          </div>
          <div className="experience-extras">
            <a href="#vr"><Gamepad2 /><span><strong>Also on site</strong>VR chairs</span></a>
            <a href="#portable"><Puzzle /><span><strong>Escape in a box</strong>Play here, some can come to you</span></a>
            <a href="#boardgames"><ShoppingBag /><span><strong>Board games</strong>For sale, new & secondhand</span></a>
            <button type="button" onClick={() => setContactOpen(true)}><Handshake /><span><strong>We buy board games</strong>Got games to sell? Talk to us</span></button>
          </div>
        </div>
      </section>

      <section className="booking-section" id="book">
        <div className="booking-heading">
          <p className="eyebrow dark"><span /> Box office</p>
          <h2>Your next great<br /><em>story starts here.</em></h2>
          <p>Pick your adventure, choose a time that suits and you’re booked in. Live availability, straight from our calendar.</p>
        </div>
        <div className="booking-embed">
          <iframe id="booking-frame" title="Book a session at Beyond the Box" src={widgetSrc} style={{ height: widgetHeight }} />
          <p className="booking-embed-note">
            <ShieldCheck size={16} /> No payment is taken online. Trouble booking?{' '}
            {phone && <>Call <a href={tel}>{phone}</a> or{' '}</>}
            <a href={BOOKING_PAGE} target="_blank" rel="noreferrer">open the booking page on its own</a>.
          </p>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="reviews-section" id="reviews">
          <div className="reviews-heading">
            <div>
              <strong>{rating}</strong>
              <div className="stars">{[0, 1, 2, 3, 4].map((s) => <Star key={s} fill="currentColor" />)}</div>
            </div>
            <h2>Escaped with<br /><em>good stories.</em></h2>
            <p>Based on Google reviews from real players.</p>
          </div>
          <ReviewScroller reviews={reviews} />
        </section>
      )}

      <Faq items={faqItems} phone={phone} tel={tel} />

      <section className="visit-section" id="visit">
        <div className="visit-main">
          <p className="eyebrow light"><span /> Plan your visit</p>
          <h2>Ready when<br /><em>you are.</em></h2>
          <p>Sessions run by appointment, so booking ahead is the best way to get the room and time you want.</p>
          <div className="contact-links">
            {phone && <a href={tel}><Phone /> <span><small>Call us</small>{phone}</span></a>}
            {biz.facebookUrl && <a href={biz.facebookUrl} target="_blank" rel="noreferrer"><Facebook /> <span><small>Message us</small>Facebook</span></a>}
            <button type="button" className="contact-us-btn" onClick={() => setContactOpen(true)}>
              <MessageSquareText /> <span><small>Questions?</small>Contact us</span>
            </button>
          </div>
          {(biz.address1 || biz.address2) && (
            <p className="visit-address">
              <MapPin size={16} /> {[biz.address1, biz.address2].filter(Boolean).join(', ')}
              {biz.mapUrl && <> · <a href={biz.mapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></>}
            </p>
          )}
        </div>
        <div className="hours-card">
          <div className="hours-title"><Clock3 /><span><small>Opening hours</small>By appointment</span></div>
          {!data && <p>{loadingNote}</p>}
          {hours.map((h) => (
            <div className="hours-row" key={h.days}><span>{h.days}</span><strong>{h.hours}</strong></div>
          ))}
          {biz.holidayHours && <div className="hours-row"><span>School & public holidays</span><strong>{biz.holidayHours}</strong></div>}
          {biz.hoursNote && <p className="hours-note">{biz.hoursNote}</p>}
          {phone && <p>Need another time? Give us a call and we’ll see what we can do.</p>}
          <button className="button cream" type="button" onClick={() => bookGame()}>Book now <Ticket size={18} /></button>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-brand">
          <img src={asset('/images/btb-logo.webp')} alt="Beyond the Box Escape Rooms" width="720" height="322" />
          <p>Escape rooms, escape rooms in a box, VR and board games, run by us in {town || 'Hawke’s Bay'}, New Zealand.</p>
        </div>
        <div>
          <strong>Explore</strong>
          <a href="#rooms">Escape rooms</a>
          <a href="#portable">Escape rooms in a box</a>
          <a href="#vr">VR chairs</a>
          <a href="#boardgames">Board games</a>
          <a href="#book">Book a session</a>
        </div>
        <div>
          <strong>Visit</strong>
          <button type="button" className="footer-link" onClick={() => setContactOpen(true)}>Contact us</button>
          <a href="#visit">Opening hours</a>
          <a href="#faq">FAQs</a>
          {phone && <a href={tel}>{phone}</a>}
          {biz.facebookUrl && <a href={biz.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>}
        </div>
        {stats?.fromPP != null && (
          <div className="footer-ticket"><Ticket /><span><small>Room entry from</small><strong>{money(stats.fromPP)}</strong> per person</span></div>
        )}
        <p className="copyright">© {new Date().getFullYear()} Beyond the Box Escape Rooms</p>
      </footer>

      <MiniTicket info={ticket} onBack={(top) => {
        const frame = document.getElementById('booking-frame')
        if (frame) scrollToY(() => pageY(frame) + top - navBottom() - 12)
      }} />
      {contactOpen && <ContactCard biz={biz} onClose={() => setContactOpen(false)} onMessage={openMessageForm} />}
      {openRoom && roomsById[openRoom] && (
        <RoomFile
          room={roomsById[openRoom]}
          asset={asset}
          phone={phone}
          tel={tel}
          onClose={closeRoom}
          onContact={() => { closeRoom(); setContactOpen(true) }}
          onBook={(gameId) => { closeRoom(); window.setTimeout(() => bookGame(gameId), 60) }}
        />
      )}
    </main>
  )
}
