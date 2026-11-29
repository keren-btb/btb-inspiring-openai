import { Star } from 'lucide-react'
import type { Review } from '../lib/btb'

// Google reviews from the BtB app (Settings > Website > Reviews), scrolling slowly sideways.
const when = (d?: string | null) =>
  d ? new Date(`${d.slice(0, 10)}T12:00`).toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' }) : ''

function ReviewCard({ r, hidden }: { r: Review; hidden?: boolean }) {
  const long = r.review_text.length > 260
  return (
    <blockquote className="rs-card" aria-hidden={hidden || undefined}>
      <div className="rs-stars" aria-label={`${r.rating} out of 5 stars`}>
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={16} fill={i < r.rating ? 'currentColor' : 'none'} />)}
      </div>
      <p className={long ? 'rs-long' : undefined}>“{r.review_text}”</p>
      <footer>
        <strong>{r.reviewer_name}</strong>
        <span>{[r.room, when(r.review_date)].filter(Boolean).join(' · ') || 'Google review'}</span>
      </footer>
    </blockquote>
  )
}

export function ReviewScroller({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return null
  const dur = Math.max(30, reviews.length * 7)
  return (
    <div className="rs-viewport" tabIndex={0} aria-label="Google reviews from our players">
      {/* The list is shown twice so the scroll loops smoothly; the copy is hidden from screen readers. */}
      <div className="rs-track" style={{ '--rs-dur': `${dur}s` } as React.CSSProperties}>
        {reviews.map((r, i) => <ReviewCard key={`a${i}`} r={r} />)}
        {reviews.map((r, i) => <ReviewCard key={`b${i}`} r={r} hidden />)}
      </div>
    </div>
  )
}

// Average star rating, e.g. "5.0"
export const averageRating = (reviews: Review[]) =>
  reviews.length ? (reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1) : null
