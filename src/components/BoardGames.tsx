import { ChevronRight, Heart, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { appPage, asset, loadBoardGames, telHref, type ShopGame } from '../lib/btb'

// ---- Board games: live list of games for sale, straight from the BtB app's POS products ----
export function BoardGamesSection({ phone }: { phone?: string }) {
  const [games, setGames] = useState<ShopGame[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    // public_board_games() returns only name + sell_price of in-stock games (see btb-app/sql)
    loadBoardGames()
      .then((rows: ShopGame[]) => setGames(rows))
      .catch(() => setFailed(true))
  }, [])

  const q = query.trim().toLowerCase()
  const matches = (games ?? []).filter((g) => !q || g.name.toLowerCase().includes(q))
  const shown = showAll || q ? matches : matches.slice(0, 24)
  const price = (n: number) => `$${Number(n) % 1 ? Number(n).toFixed(2) : Number(n)}`

  return (
    <section className="boardgames-section" id="boardgames">
      <div className="section-heading">
        <div>
          <p className="eyebrow dark"><span /> Board games</p>
          <h2>Roll the dice.<br /><em>Take one home.</em></h2>
        </div>
        <p>Take a game home. We sell board games new and secondhand. Have a browse of what’s on our shelves below.</p>
      </div>

      <img className="bg-banner" src={asset('/images/board-games.svg')} alt="Illustration of board games: dice, meeples, cards and a game board" />

      <div className="bg-grid">
        <div className="bg-shop">
          <div className="bg-shop-head">
            <div>
              <small>Games for sale</small>
              <h3>{games ? `${games.length} games on our shelves` : 'Games on our shelves'}</h3>
            </div>
            <label className="bg-search">
              <Search size={17} />
              <input type="search" placeholder="Search for a game…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search games for sale" />
            </label>
          </div>

          {failed && <p className="bg-note">We couldn’t load the list just now. {phone ? <>Give us a call on <a href={telHref(phone)}>{phone}</a> and we’ll check for you.</> : 'Please try again soon.'}</p>}
          {!games && !failed && <p className="bg-note">Loading games…</p>}
          {games && (
            <>
              <ul className="bg-list">
                {shown.map((g, i) => (
                  <li key={`${g.name}-${i}`}><span>{g.name}</span><strong>{price(g.sell_price)}</strong></li>
                ))}
              </ul>
              {q && matches.length === 0 && <p className="bg-note">No match for “{query}” right now.</p>}
              {!q && !showAll && matches.length > 24 && (
                <button type="button" className="bg-more" onClick={() => setShowAll(true)}>Show all {matches.length} games <ChevronRight size={16} /></button>
              )}
            </>
          )}
          <div className="bg-wishlist">
            <Heart size={18} />
            <span>Can’t see the game you want? <a href={appPage('game_wishlist_form.html')} target="_blank" rel="noreferrer">Join our wishlist</a> and we’ll let you know when a copy comes in.</span>
          </div>
          <p className="bg-fineprint">Please note: this list may not always be correct. Games sell quickly and prices can change, so give us a call or message before you come in for a particular game. Prices in NZD.</p>
        </div>
      </div>
    </section>
  )
}

