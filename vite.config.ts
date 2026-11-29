import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'

// Where the website lives. Today it's in the test folder; at go-live change these
// (or set them when building), e.g. SITE_BASE=/ SITE_URL=https://www.btbescaperooms.co.nz/
//   SITE_BASE — the website's folder on the server
//   APP_BASE  — the folder with the BtB app pages (booking page, gift vouchers, wishlist)
//   SITE_URL  — full public address, used for Google and Facebook link previews
const SITE_BASE = process.env.SITE_BASE || '/test/new-site/'
const APP_BASE = process.env.APP_BASE || '/test/'
const SITE_URL = process.env.SITE_URL || `https://www.btbescaperooms.co.nz${SITE_BASE}`

const config = defineConfig({
  base: SITE_BASE,
  define: {
    'import.meta.env.VITE_APP_BASE': JSON.stringify(APP_BASE),
    'import.meta.env.VITE_SITE_URL': JSON.stringify(SITE_URL),
  },
  plugins: [
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: false, // single page; links to the app (/test/*.html) live outside this build
      },
    }),
    viteReact(),
  ],
})

export default config
