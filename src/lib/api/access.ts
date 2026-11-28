import axios from 'axios'
import { apiClient } from '@/lib/apiClient'

interface ConfirmAccessParams {
  guid: string
  /** The guest's email, or phone without spaces ("+30…", "0030…", "69…"). */
  contact: string
  /** Only for a guest without an email (after `step: "email"`) — where to send the code. */
  email?: string
  code?: string
  /** UI language — the code email is written in it. */
  lang?: string
}

export interface ConfirmAccessResult {
  success: boolean
  /** Request-code calls: "email" = this guest has no email yet, ask for one; "code" = a code was emailed. */
  step?: 'email' | 'code'
  /** step "code": the masked address the code went to, e.g. "n••e@example.com". */
  sentTo?: string
  /** step "code", local dev only (backend without email configured): the code itself. */
  devCode?: string
  /** Only present once `code` was verified — see PUBLIC-API.md. */
  displayName?: string
  /** Only present once `code` was verified — see PUBLIC-API.md. */
  maxAttendees?: number
  /** Only present once `code` was verified — signed guest session token. See PUBLIC-API.md. */
  token?: string
  /** Only present once `code` was verified — ISO date, celebrationDate + 1 day, same as `token`'s own expiry. */
  expiresAt?: string
}

/** Why a sign-in call failed, from the backend's status/error (see PUBLIC-API.md). */
export type AccessError =
  | 'invalidContact'
  | 'invalidEmail'
  | 'notFound'
  | 'tooSoon'
  | 'emailFailed'
  | 'generic'

export function accessErrorOf(err: unknown): AccessError {
  if (!axios.isAxiosError(err) || !err.response) return 'generic'
  const code = (err.response.data as { error?: string } | undefined)?.error
  if (code === 'invalidContact' || code === 'invalidEmail' || code === 'tooSoon') return code
  if (code === 'emailFailed' || code === 'emailUnavailable') return 'emailFailed'
  if (err.response.status === 404) return 'notFound'
  return 'generic'
}

export interface RedeemInviteResult extends ConfirmAccessResult {
  /** The guest's own email or phone — what the RSVP endpoint matches on. */
  contact?: string
}

// GET /api/public/access/invite — see PUBLIC-API.md in app.our-venues.com.
// A guest's personal invitation link (…?invite=<code>) signs them in
// directly: same result as access/confirm's verified step, plus `contact`.
export async function redeemInvite(guid: string, invite: string): Promise<RedeemInviteResult> {
  const { data } = await apiClient.get<RedeemInviteResult>('/public/access/invite', {
    params: { guid, invite },
  })
  return data
}

// POST /api/public/access/confirm — see PUBLIC-API.md in app.our-venues.com.
// Used by GuestLoginForm (reservation page, private-site gate, Live Events
// upload): first without `code` to have one emailed (with `email` when the
// guest has none yet), then with `code` to verify. Throws on 4xx/5xx — map
// with accessErrorOf().
export async function confirmAccess(params: ConfirmAccessParams): Promise<ConfirmAccessResult> {
  const { data } = await apiClient.post<ConfirmAccessResult>('/public/access/confirm', params)
  return data
}
