import type { Challenge, ChallengeResult, Completion } from './types'
import { addDays, toLocalDate } from './dates'

/**
 * Peer-to-peer challenges. There is no server: a challenge is a code/link that a friend imports into
 * their own installation. Results are SELF-REPORTED and never verified.
 *
 * `ChallengeTransport` is the seam for a future realtime backend (leagues, live leaderboards):
 * implement it with a server and set `verified: true` on results that the server confirmed.
 */
export interface ChallengeTransport {
  readonly kind: 'code' | 'realtime'
  readonly verified: boolean
  encodeChallenge(c: Challenge): string
  decodeChallenge(code: string): SharedChallenge | null
  encodeResult(c: Challenge, name: string, completions: number, xp: number): string
  decodeResult(code: string): SharedResult | null
}

export interface SharedChallenge { id: string; title: string; skillName: string; target: number; days: number; creator: string }
export interface SharedResult extends SharedChallenge { name: string; completions: number; xp: number }

const b64 = {
  enc: (o: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))),
}

const clampStr = (v: unknown, n: number) => String(v ?? '').slice(0, n)
const clampInt = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v)) || min))

function toShared(o: any): SharedChallenge | null {
  if (!o || typeof o.i !== 'string' || !o.t) return null
  return { id: clampStr(o.i, 40), title: clampStr(o.t, 60), skillName: clampStr(o.s, 32), target: clampInt(o.n, 1, 999), days: clampInt(o.d, 1, 365), creator: clampStr(o.c, 24) || 'A friend' }
}

export const codeTransport: ChallengeTransport = {
  kind: 'code',
  verified: false,
  encodeChallenge: (c) => 'LU1.' + b64.enc({ i: c.id, t: c.title, s: c.skillName, n: c.target, d: c.days, c: c.creator }),
  decodeChallenge(code) {
    try {
      const m = code.trim().match(/^LU1\.([A-Za-z0-9_-]+)$/)
      return m ? toShared(b64.dec(m[1])) : null
    } catch { return null }
  },
  encodeResult: (c, name, completions, xp) =>
    'LU1R.' + b64.enc({ i: c.id, t: c.title, s: c.skillName, n: c.target, d: c.days, c: c.creator, nm: name, k: completions, x: xp }),
  decodeResult(code) {
    try {
      const m = code.trim().match(/^LU1R\.([A-Za-z0-9_-]+)$/)
      if (!m) return null
      const o = b64.dec(m[1]); const base = toShared(o)
      if (!base) return null
      return { ...base, name: clampStr(o.nm, 24) || 'A friend', completions: clampInt(o.k, 0, 9999), xp: clampInt(o.x, 0, 9_999_999) }
    } catch { return null }
  },
}

/** Pull a challenge/result code out of pasted text or a full link. */
export function extractCode(input: string): string {
  const m = input.match(/LU1R?\.[A-Za-z0-9_-]+/)
  return m ? m[0] : input.trim()
}

export function challengeUrl(code: string): string {
  const base = location.href.split('#')[0]
  return `${base}#/${code.startsWith('LU1R.') ? 'r' : 'c'}/${code}`
}

export function challengeWindow(c: Challenge): { start: string; end: string } {
  const start = toLocalDate(new Date(c.startedAt))
  return { start, end: addDays(start, c.days - 1) }
}

export interface ChallengeProgress {
  completions: number
  xp: number
  target: number
  pct: number
  daysLeft: number
  status: 'active' | 'won' | 'ended'
}

export function challengeProgress(c: Challenge, completions: Completion[], today: string): ChallengeProgress {
  const { start, end } = challengeWindow(c)
  const mine = completions.filter((x) => x.date >= start && x.date <= end && (!c.skillId || x.skillIds.includes(c.skillId)))
  const done = mine.length
  const daysLeft = Math.max(0, Math.round((new Date(end + 'T00:00').getTime() - new Date(today + 'T00:00').getTime()) / 86_400_000) + 1)
  return {
    completions: done, xp: mine.reduce((s, x) => s + x.xp, 0), target: c.target,
    pct: Math.min(1, done / c.target), daysLeft: today > end ? 0 : daysLeft,
    status: done >= c.target ? 'won' : today > end ? 'ended' : 'active',
  }
}

export function standings(c: Challenge, me: { name: string; progress: ChallengeProgress }) {
  const rows = [
    { id: 'me', name: me.name, completions: me.progress.completions, xp: me.progress.xp, me: true, selfReported: false },
    ...c.results.map((r: ChallengeResult) => ({ id: r.id, name: r.name, completions: r.completions, xp: r.xp, me: false, selfReported: true })),
  ]
  return rows.sort((a, b) => b.completions - a.completions || b.xp - a.xp)
}
