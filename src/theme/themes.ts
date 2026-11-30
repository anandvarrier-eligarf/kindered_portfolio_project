/**
 * Visual directions (see docs/03-VISUAL-DIRECTIONS.md). Each theme is a set of CSS token
 * overrides in themes.css plus a few signature touches (see touches.tsx). 'sage' is the
 * baseline and has no overrides, so the default look is unchanged.
 */
export type ThemeId = 'sage' | 'letters' | 'dusk' | 'block'

export interface ThemeMeta {
  id: ThemeId
  name: string
  /** One-line idea, from the spec. */
  idea: string
  bestFor: string
  /** canvas, primary, accent, soft, text */
  swatches: string[]
  display: string
  ui: string
  /** Google Fonts stylesheet for this theme (null when the fonts already ship in index.html). */
  fonts: string | null
  dark?: boolean
  /** Browser UI colour (meta theme-color) while the theme is active. */
  chrome: string
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'sage',
    name: 'Sage',
    idea: 'The current baseline: calm sage, warm cream, soft shadows.',
    bestFor: 'Comparison',
    swatches: ['#FBF8F3', '#284F3B', '#C4643F', '#D7E7DD', '#1F2A2E'],
    display: 'Fraunces',
    ui: 'Figtree',
    fonts: null,
    chrome: '#FBF8F3',
  },
  {
    id: 'letters',
    name: 'Letters',
    idea: 'Therapy as a conversation you write down: paper, ink and margin notes.',
    bestFor: 'Parents, working adults, employers',
    swatches: ['#F6F1E7', '#2E2C7A', '#D2462A', '#E7E6F5', '#1C1B33'],
    display: 'Instrument Serif',
    ui: 'Instrument Sans',
    fonts: 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Instrument+Sans:wght@400;500;600;700&family=Caveat:wght@500;600;700&display=swap',
    chrome: '#F6F1E7',
  },
  {
    id: 'dusk',
    name: 'Dusk',
    idea: 'A light left on for you: a calm, dark room with one warm lamp.',
    bestFor: 'Students, queer users, anyone up at 11 PM',
    swatches: ['#11132A', '#6A61E0', '#F4B860', '#EE97A8', '#F4EFE6'],
    display: 'Newsreader',
    ui: 'Manrope',
    fonts: 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,500;1,6..72,300;1,6..72,400&family=Manrope:wght@400;500;600;700&display=swap',
    dark: true,
    chrome: '#11132A',
  },
  {
    id: 'block',
    name: 'Block print',
    idea: 'Human, repeated, imperfect: stamped motifs, indigo and natural dyes.',
    bestFor: 'Students, LGBTQIA+, families, the website',
    swatches: ['#FBF3E4', '#2D3A8C', '#C2502F', '#E0A526', '#23180F'],
    display: 'Bricolage Grotesque',
    ui: 'Figtree',
    fonts: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&display=swap',
    chrome: '#FBF3E4',
  },
]

export const DEFAULT_THEME: ThemeId = 'sage'
export const THEME_KEY = 'kindred.theme'
export const SWITCHER_KEY = 'kindred.theme.switcher'

export const isThemeId = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v)
export const themeMeta = (id: ThemeId) => THEMES.find((t) => t.id === id)!

/** Adds the theme's Google Fonts stylesheet once. Safe to call repeatedly. */
export function loadThemeFonts(id: ThemeId) {
  const href = themeMeta(id).fonts
  if (!href || typeof document === 'undefined') return
  const linkId = `kindred-font-${id}`
  if (document.getElementById(linkId)) return
  const link = document.createElement('link')
  link.id = linkId
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}
