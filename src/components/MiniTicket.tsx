import { useEffect, useState } from 'react'
import { APP_BASE } from '../lib/btb'

// While someone is part-way through booking and scrolls away from their ticket,
// a small ticket appears under the menu that takes them back to it.
// The booking page (inside the iframe) tells us about the ticket with a 'btb-ticket' message.
export type TicketInfo = { active?: boolean; game?: string; meta?: string; photo?: string; top: number; bottom: number }

export function MiniTicket({ info, onBack }: { info: TicketInfo | null; onBack: (top: number) => void }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const check = () => {
      const frame = document.getElementById('booking-frame')
      const nav = document.querySelector('.site-nav')
      if (!info?.active || !frame || !nav) { setShow(false); return }
      const f = frame.getBoundingClientRect()
      const navBottom = nav.getBoundingClientRect().bottom
      const ticketGone = f.top + info.bottom < navBottom + 8
      const stillBooking = f.bottom > navBottom + 140
      setShow(ticketGone && stillBooking)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check) }
  }, [info])
  if (!info) return null
  const photo = info.photo ? (/^https?:|^\//.test(info.photo) ? info.photo : `${APP_BASE}${info.photo}`) : ''
  return (
    <button
      type="button"
      className={`mini-ticket${show ? ' show' : ''}`}
      onClick={() => onBack(info.top)}
      aria-label="Back to your ticket"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
    >
      <span className="mt-photo" style={photo ? { backgroundImage: `url("${photo.replace(/"/g, '%22')}")` } : undefined} />
      <span className="mt-body">
        <span className="mt-game">{info.game}</span>
        <span className="mt-meta">{info.meta}</span>
      </span>
      <span className="mt-up">↑ Ticket</span>
    </button>
  )
}
