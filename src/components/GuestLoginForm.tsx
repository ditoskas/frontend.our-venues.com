import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, LogIn, Mail, RotateCw } from 'lucide-react'
import { useCelebration } from '@/context/CelebrationContext'
import { accessErrorOf, confirmAccess, type AccessError, type ConfirmAccessResult } from '@/lib/api/access'
import { setVerifiedGuestSession } from '@/lib/guestSessionStorage'

type Step = 'contact' | 'email' | 'code'

interface GuestLoginFormProps {
  /** Called once the code is verified — the contact the guest entered, plus what the backend returned for it. */
  onVerified: (contact: string, result: ConfirmAccessResult) => void
}

// Same rules as the backend (PUBLIC-API.md → access/confirm): a phone is
// digits with an optional leading "+" and no spaces — "+306938699188",
// "00306938699188" and "6938699188" are all accepted and find the same guest.
const PHONE_PATTERN = /^\+?\d{8,15}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type ContactProblem = 'spaces' | 'invalidPhone' | 'invalidEmail' | null

function contactProblem(raw: string): ContactProblem {
  const value = raw.trim()
  if (value.includes('@')) return EMAIL_PATTERN.test(value) ? null : 'invalidEmail'
  if (/\s/.test(value)) return 'spaces'
  return PHONE_PATTERN.test(value) ? null : 'invalidPhone'
}

const inputClass =
  'w-full rounded-lg border border-natural-border bg-white px-4 py-2.5 font-sans text-sm text-natural-text focus:border-natural-accent focus:outline-none'
const buttonClass =
  'flex items-center justify-center gap-2 rounded-lg bg-natural-accent px-4 py-2.5 font-sans text-sm font-medium text-natural-bg transition hover:opacity-90 disabled:opacity-60'
const linkClass = 'font-sans text-xs text-natural-muted underline-offset-2 hover:text-natural-accent hover:underline disabled:opacity-60'

/**
 * Guest sign-in shared by the reservation page, the private-site gate and the
 * Live Events upload — see PUBLIC-API.md's POST /api/public/access/confirm.
 * 1. contact: phone (any format, no spaces) or email;
 * 2. email:   only when the guest has no email yet — the code goes there and
 *             the address is saved once the code is verified;
 * 3. code:    the 6-digit code from the email.
 */
export function GuestLoginForm({ onVerified }: GuestLoginFormProps) {
  const { t, i18n } = useTranslation()
  const { celebrationId } = useCelebration()

  const [step, setStep] = useState<Step>('contact')
  const [contact, setContact] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [devCode, setDevCode] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const errorText = (e: AccessError, during: Step) => {
    if (during === 'code' && e === 'notFound') return t('pages.access.wrongCode')
    if (during === 'email' && e === 'invalidEmail') return t('pages.access.emailNotUsable')
    return t(`pages.access.errors.${e}`)
  }

  // Steps 1/2 — ask for a code (with `emailForCode` when the guest has none).
  const requestCode = async (emailForCode: string | undefined, during: Step) => {
    setLoading(true)
    setError(null)
    setResent(false)
    try {
      const result = await confirmAccess({
        guid: celebrationId,
        contact: contact.trim(),
        email: emailForCode,
        lang: i18n.resolvedLanguage,
      })
      if (result.step === 'email') {
        setStep('email')
      } else {
        setSentTo(result.sentTo ?? null)
        setDevCode(result.devCode ?? null)
        if (step === 'code') setResent(true)
        setStep('code')
      }
    } catch (err) {
      setError(errorText(accessErrorOf(err), during))
    } finally {
      setLoading(false)
    }
  }

  const handleContact = (e: FormEvent) => {
    e.preventDefault()
    const problem = contactProblem(contact)
    if (problem) {
      setError(t(`pages.access.contactProblems.${problem}`))
      return
    }
    void requestCode(undefined, 'contact')
  }

  const handleEmail = (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError(t('pages.access.contactProblems.invalidEmail'))
      return
    }
    void requestCode(email.trim(), 'email')
  }

  const handleCode = async (e: FormEvent) => {
    e.preventDefault()
    const value = code.replace(/\s/g, '')
    if (!/^\d{6}$/.test(value)) {
      setError(t('pages.access.wrongCode'))
      return
    }
    setLoading(true)
    setError(null)
    try {
      const result = await confirmAccess({ guid: celebrationId, contact: contact.trim(), code: value })
      // Remembered so a returning visit (or the Live Events modal) skips
      // signing in again — see guestSessionStorage.ts.
      if (result.token && result.expiresAt) {
        setVerifiedGuestSession(celebrationId, {
          contact: contact.trim(),
          token: result.token,
          expiresAt: result.expiresAt,
          displayName: result.displayName,
          maxAttendees: result.maxAttendees ?? null,
        })
      }
      onVerified(contact.trim(), result)
    } catch (err) {
      setError(errorText(accessErrorOf(err), 'code'))
    } finally {
      setLoading(false)
    }
  }

  const startOver = () => {
    setStep('contact')
    setEmail('')
    setCode('')
    setSentTo(null)
    setDevCode(null)
    setResent(false)
    setError(null)
  }

  const errorLine = error && <p className="font-sans text-xs text-red-600">{error}</p>

  if (step === 'contact') {
    return (
      <form onSubmit={handleContact} noValidate className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-1.5 text-left">
          <label htmlFor="contact" className="font-sans text-xs uppercase tracking-widest text-natural-muted">
            {t('pages.access.contactLabel')}
          </label>
          <input
            id="contact"
            type="text"
            inputMode="email"
            value={contact}
            onChange={(e) => {
              setContact(e.target.value)
              setError(null)
            }}
            required
            autoComplete="email"
            placeholder="6938699188 / name@example.com"
            className={inputClass}
          />
          <p className="font-sans text-xs text-natural-muted">{t('pages.access.contactHint')}</p>
        </div>
        {errorLine}
        <button type="submit" disabled={loading || !contact.trim()} className={buttonClass}>
          <Send className="h-4 w-4" aria-hidden="true" />
          {t('pages.access.sendButton')}
        </button>
      </form>
    )
  }

  if (step === 'email') {
    return (
      <form onSubmit={handleEmail} noValidate className="flex w-full flex-col gap-4">
        <p className="rounded-lg border border-natural-border bg-natural-soft px-4 py-2.5 text-left font-sans text-sm text-natural-text">
          {t('pages.access.needEmail')}
        </p>
        <div className="flex flex-col gap-1.5 text-left">
          <label htmlFor="guest-email" className="font-sans text-xs uppercase tracking-widest text-natural-muted">
            {t('pages.access.emailLabel')}
          </label>
          <input
            id="guest-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError(null)
            }}
            required
            autoComplete="email"
            className={inputClass}
          />
        </div>
        {errorLine}
        <button type="submit" disabled={loading || !email.trim()} className={buttonClass}>
          <Mail className="h-4 w-4" aria-hidden="true" />
          {t('pages.access.sendCodeButton')}
        </button>
        <button type="button" onClick={startOver} className={linkClass}>
          {t('pages.access.changeContact')}
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleCode} noValidate className="flex w-full flex-col gap-4">
      <p className="rounded-lg border border-natural-border bg-natural-soft px-4 py-2.5 text-left font-sans text-sm text-natural-text">
        {sentTo ? t('pages.access.codeSent', { email: sentTo }) : t('pages.access.codeSentNoAddress')}
      </p>
      {devCode && (
        <p className="rounded-lg border border-dashed border-natural-dashed px-4 py-2 text-left font-sans text-xs text-natural-muted">
          {t('pages.access.devCodeNote', { code: devCode })}
        </p>
      )}
      <div className="flex flex-col gap-1.5 text-left">
        <label htmlFor="code" className="font-sans text-xs uppercase tracking-widest text-natural-muted">
          {t('pages.access.codeLabel')}
        </label>
        <input
          id="code"
          type="text"
          inputMode="numeric"
          maxLength={7}
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            setError(null)
          }}
          required
          autoComplete="one-time-code"
          className={`${inputClass} text-center text-lg tracking-[0.4em]`}
        />
      </div>
      {errorLine}
      {resent && !error && <p className="font-sans text-xs text-emerald-700">{t('pages.access.resent')}</p>}
      <button type="submit" disabled={loading || !code.trim()} className={buttonClass}>
        <LogIn className="h-4 w-4" aria-hidden="true" />
        {t('pages.access.loginButton')}
      </button>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => void requestCode(email.trim() || undefined, 'code')}
          className={`${linkClass} flex items-center gap-1`}
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" />
          {t('pages.access.resend')}
        </button>
        <button type="button" onClick={startOver} className={linkClass}>
          {t('pages.access.changeContact')}
        </button>
      </div>
    </form>
  )
}
