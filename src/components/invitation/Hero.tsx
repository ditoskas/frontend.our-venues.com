import type { CSSProperties } from 'react'
import { Heart, Sparkles, ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCelebration } from '@/context/CelebrationContext'
import { resolveBackendAssetUrl } from '@/lib/apiClient'
import { pickLocalized } from '@/lib/localized'
import { celebrationNames } from '@/lib/celebrationNames'

// Exported so other pages needing "the hero banner" (e.g. LiveDisplayPage's
// no-events-yet fallback) resolve the exact same image/fallback this
// section uses, rather than duplicating the URL.
export const FALLBACK_HERO_IMAGE =
  'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1920&q=80'

// Two looks:
// - Marriage: the dark, photo-led hero (stone overlay, light text).
// - Christening: a light hero in the celebration's palette (its base color,
//   see `@/lib/theme`): the photo under a wash of `natural-bg`, text
//   in `natural-text`, accents in `natural-accent` — so the theme shows from
//   the first screen. Says only who it's for: the baby's name once set
//   (`@/lib/celebrationNames`), never the parents.
// Either look can be overridden from the admin (Celebration Info → cover
// colors): `heroDateColor` for the icon + date line, `heroInfoColor` for all
// other text on the cover. Unset = the classes below.
const HEX_RE = /^#[0-9a-f]{6}$/i
const hex = (v: string | null | undefined) => (v && HEX_RE.test(v) ? v : undefined)
export function Hero() {
  const { t, i18n } = useTranslation()
  const { celebration } = useCelebration()
  const { celebrationDate, headline, quote, heroBackgroundUrl } = celebration.celebrationInfo
  const dateColor = hex(celebration.celebrationInfo.heroDateColor)
  const infoColor = hex(celebration.celebrationInfo.heroInfoColor)
  const dateStyle: CSSProperties | undefined = dateColor ? { color: dateColor } : undefined
  const infoStyle: CSSProperties | undefined = infoColor ? { color: infoColor } : undefined
  const lineStyle: CSSProperties | undefined = dateColor
    ? { backgroundColor: dateColor, opacity: 0.6 }
    : undefined
  const isMarriage = celebration.type === 'Marriage'
  const { name1, name2 } = celebrationNames(celebration)

  const localizedHeadline = pickLocalized(headline, i18n.resolvedLanguage)
  const localizedQuote = pickLocalized(quote, i18n.resolvedLanguage)

  const backgroundImage = heroBackgroundUrl
    ? resolveBackendAssetUrl(heroBackgroundUrl)
    : FALLBACK_HERO_IMAGE

  const formattedDate = celebrationDate
    ? new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(celebrationDate))
    : null

  const look = isMarriage
    ? {
        section: 'bg-stone-900',
        image: 'opacity-50',
        overlay: 'bg-gradient-to-t from-stone-950 via-stone-900/40 to-stone-950/70',
        text: 'text-white',
        name: 'text-stone-100 drop-shadow-md',
        headline: 'text-stone-200',
        quote: 'text-stone-300',
        hint: 'text-stone-400',
      }
    : {
        section: 'bg-natural-soft',
        image: 'opacity-35',
        overlay: 'bg-gradient-to-b from-natural-bg/70 via-natural-soft/60 to-natural-bg',
        text: 'text-natural-text',
        name: 'text-natural-text',
        headline: 'text-natural-text',
        quote: 'text-natural-muted',
        hint: 'text-natural-muted',
      }
  const Icon = isMarriage ? Heart : Sparkles

  return (
    <section className={`relative flex h-[85vh] min-h-[500px] w-full items-center justify-center overflow-hidden ${look.section}`}>
      <div className="absolute inset-0 z-0">
        <img
          src={backgroundImage}
          alt=""
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${look.image}`}
        />
        <div className={`absolute inset-0 ${look.overlay}`} />
      </div>

      <div className={`relative z-10 flex max-w-4xl flex-col items-center px-6 text-center ${look.text}`}>
        <Icon className="mb-4 h-10 w-10 animate-pulse text-natural-accent opacity-90" style={dateStyle} aria-hidden="true" />

        {formattedDate && (
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-6 bg-natural-accent/60 sm:w-12" style={lineStyle} />
            <span className="font-sans text-[10px] font-semibold uppercase tracking-widest text-natural-accent sm:text-xs" style={dateStyle}>
              {t('pages.invitation.saveTheDate')} • {formattedDate}
            </span>
            <span className="h-px w-6 bg-natural-accent/60 sm:w-12" style={lineStyle} />
          </div>
        )}

        {isMarriage ? (
          <h1 className={`mb-6 font-serif text-4xl font-light leading-none tracking-tight sm:text-6xl md:text-7xl ${look.name}`} style={infoStyle}>
            {celebration.coupleInfo.husband.firstName} {celebration.coupleInfo.husband.lastName}{' '}
            <br className="sm:hidden" />
            <span className="mx-2 font-serif text-2xl font-normal italic text-natural-accent sm:mx-3 sm:text-4xl" style={infoStyle}>
              &amp;
            </span>
            <br className="sm:hidden" />
            {celebration.coupleInfo.wife.firstName} {celebration.coupleInfo.wife.lastName}
          </h1>
        ) : (
          <h1 className={`mb-6 font-serif text-5xl font-light leading-none tracking-tight sm:text-7xl md:text-8xl ${look.name}`} style={infoStyle}>
            {/* The baby's name; the parents' first names until it's set. */}
            {name2 ? `${name1} & ${name2}` : name1}
          </h1>
        )}

        {localizedHeadline && (
          <p className={`mb-8 max-w-xl font-serif text-sm font-light uppercase leading-relaxed tracking-widest sm:text-lg ${look.headline}`} style={infoStyle}>
            {localizedHeadline}
          </p>
        )}

        {localizedQuote && (
          <p className={`max-w-lg font-sans text-xs font-light italic leading-relaxed sm:text-sm ${look.quote}`} style={infoStyle}>
            &ldquo;{localizedQuote}&rdquo;
          </p>
        )}

        <button
          type="button"
          onClick={() => document.getElementById('countdown')?.scrollIntoView({ behavior: 'smooth' })}
          className={`mt-10 flex flex-col items-center gap-1.5 transition-colors hover:text-natural-accent focus:outline-none ${look.hint}`}
          style={infoStyle}
        >
          <span className="font-sans text-[10px] uppercase tracking-widest">
            {t('pages.invitation.scrollHint')}
          </span>
          <ChevronDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
