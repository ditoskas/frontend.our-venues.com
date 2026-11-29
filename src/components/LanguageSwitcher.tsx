import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Languages } from 'lucide-react'
import { supportedLanguages, type SupportedLanguage } from '@/i18n'

// Compact dropdown (saves navbar space on phones): the button shows the
// current language code, the list the full names. Closes on outside click,
// Escape, or after choosing. Each language is listed in its own name, so a
// guest who doesn't read the current language can still find theirs.
const NATIVE_NAMES: Record<SupportedLanguage, string> = { el: 'Ελληνικά', en: 'English', ru: 'Русский' }

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = (supportedLanguages as readonly string[]).includes(i18n.resolvedLanguage ?? '')
    ? (i18n.resolvedLanguage as SupportedLanguage)
    : supportedLanguages[0]

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative font-sans text-xs text-natural-muted">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t(`language.${current}`)}
        className="flex items-center gap-1 rounded-md border border-natural-border px-2 py-1.5 uppercase tracking-wide transition hover:bg-natural-soft"
      >
        <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {current}
        <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t(`language.${current}`)}
          className="absolute right-0 z-50 mt-1 min-w-36 overflow-hidden rounded-md border border-natural-border bg-natural-bg py-1 shadow-lg"
        >
          {supportedLanguages.map((lng) => (
            <li key={lng} role="option" aria-selected={lng === current}>
              <button
                type="button"
                onClick={() => {
                  i18n.changeLanguage(lng)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition hover:bg-natural-soft ${
                  lng === current ? 'text-natural-accent' : 'text-natural-text'
                }`}
              >
                <span lang={lng}>{NATIVE_NAMES[lng]}</span>
                {lng === current && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
