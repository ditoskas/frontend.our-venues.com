import { Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCelebration } from '@/context/CelebrationContext'
import { pickLocalized } from '@/lib/localized'

// Christening only: the admin's free text about the godparent(s)
// (`celebrationInfo.godparentInfo`, translatable, may span several lines).
// Hidden when empty or for a Marriage.
export function GodparentSection() {
  const { t, i18n } = useTranslation()
  const { celebration } = useCelebration()
  if (celebration.type !== 'Christening') return null

  const text = pickLocalized(celebration.celebrationInfo.godparentInfo, i18n.resolvedLanguage)
  if (!text?.trim()) return null

  return (
    <section className="py-12 md:py-16">
      <div className="mx-auto max-w-2xl px-6 text-center">
        <Users className="mx-auto mb-3 h-6 w-6 text-natural-accent" aria-hidden="true" />
        <h2 className="font-serif text-3xl font-normal tracking-tight text-natural-text md:text-4xl">
          {t('pages.invitation.godparentTitle')}
        </h2>
        <div className="mx-auto mt-4 mb-8 h-px w-12 bg-natural-border" />
        <p className="whitespace-pre-line rounded-2xl border border-natural-border bg-natural-soft px-6 py-8 font-sans text-base font-light leading-relaxed text-natural-text">
          {text}
        </p>
      </div>
    </section>
  )
}
