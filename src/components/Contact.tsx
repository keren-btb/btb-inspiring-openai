import { Facebook, Instagram, Mail, MapPin, MessageSquareText, Phone, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { telHref, type Business } from '../lib/btb'

// "Contact us" card. Every detail comes from Settings > Website > Business details.
const handle = (url: string) => {
  const m = url.match(/(?:facebook|instagram)\.com\/([^/?#]+)/i)
  return m ? `@${m[1]}` : url.replace(/^https?:\/\//, '')
}

export function ContactCard({ biz, onClose, onMessage }: { biz: Business; onClose: () => void; onMessage: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const where = [biz.address1, biz.address2].filter(Boolean).join(', ')
  return (
    <div className="contact-backdrop" onClick={onClose}>
      <div className="contact-card" role="dialog" aria-modal="true" aria-labelledby="contact-title" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type="button" className="contact-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <p className="contact-kicker">Contact us</p>
        <h2 id="contact-title">Got a question?<br /><em>We’d love to hear from you.</em></h2>
        <div className="contact-options">
          {biz.phone && (
            <a className="contact-option" href={telHref(biz.phone)}>
              <span className="contact-icon"><Phone size={22} /></span>
              <span><strong>Call us</strong><small>{biz.phone}</small></span>
            </a>
          )}
          {biz.facebookUrl && (
            <a className="contact-option" href={biz.facebookUrl} target="_blank" rel="noreferrer">
              <span className="contact-icon"><Facebook size={22} /></span>
              <span><strong>Message us on Facebook</strong><small>{handle(biz.facebookUrl)}</small></span>
            </a>
          )}
          {biz.instagramUrl && (
            <a className="contact-option" href={biz.instagramUrl} target="_blank" rel="noreferrer">
              <span className="contact-icon"><Instagram size={22} /></span>
              <span><strong>Instagram</strong><small>{handle(biz.instagramUrl)}</small></span>
            </a>
          )}
          {biz.email && (
            <a className="contact-option" href={`mailto:${biz.email}`}>
              <span className="contact-icon"><Mail size={22} /></span>
              <span><strong>Email us</strong><small>{biz.email}</small></span>
            </a>
          )}
          <button type="button" className="contact-option" onClick={onMessage}>
            <span className="contact-icon"><MessageSquareText size={22} /></span>
            <span><strong>Send us a message</strong><small>Questions, group bookings, parties, anything</small></span>
          </button>
        </div>
        {where && (
          <p className="contact-where"><MapPin size={16} /> {where}{biz.directions ? `. ${biz.directions}` : ''}</p>
        )}
      </div>
    </div>
  )
}
