import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import '../styles.css'
import { SITE_VERSION } from '../lib/btb'

const SITE_URL: string = import.meta.env.VITE_SITE_URL || 'https://www.btbescaperooms.co.nz/test/new-site/'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Beyond the Box Escape Rooms | Hastings, Hawke’s Bay' },
      {
        name: 'description',
        content:
          'Escape rooms, escape rooms in a box, VR chairs and board games for sale (new & secondhand) in Hastings, Hawke’s Bay. Friendly for first-timers, challenging for experienced players.',
      },
      { name: 'theme-color', content: '#1b2a45' },
      { name: 'btb-site-version', content: SITE_VERSION },
      // Facebook / social link preview
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Beyond the Box Escape Rooms' },
      { property: 'og:title', content: 'Beyond the Box Escape Rooms | Hastings' },
      { property: 'og:description', content: 'Escape rooms, escape rooms in a box, VR chairs and board games in Hastings, Hawke’s Bay. Crack this week’s puzzle, then book your adventure!' },
      { property: 'og:url', content: SITE_URL },
      { property: 'og:image', content: `${SITE_URL}images/share.jpg` },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: 'Beyond the Box Escape Rooms, Hastings' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'canonical', href: SITE_URL },
      { rel: 'icon', href: `${import.meta.env.BASE_URL}favicon.ico` },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display:ital@0;1&family=Fredoka:wght@500;600;700&display=swap',
      },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NZ">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  )
}
