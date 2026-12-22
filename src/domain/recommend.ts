import type { GameState } from './types'
import { LIBRARY, categoryByKey, skillForCategory, type CategoryKey, type QuestTemplate } from './library'
import { completionCategory } from './map'
import { campaignProgress } from './campaigns'
import { addDays } from './dates'
import { CAMPAIGN_TEMPLATES } from './campaigns'
import { categoryFor } from './library'

/** Small deterministic hash so suggestions rotate daily but stay put within a day. */
export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0) / 4294967296
}
const daysBetween = (a: string, b: string) => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / 86_400_000)

export interface Recommendation { template: QuestTemplate; score: number; reason: string }

/**
 * Local recommender: no AI service, nothing leaves the phone.
 * Looks at the player's skills, stated interests, active campaigns, what they did lately and what has gone quiet.
 */
export function recommend(s: GameState, today: string, opts: { limit?: number; maxMinutes?: number; exclude?: string[] } = {}): Recommendation[] {
  const skills = Object.values(s.skills).filter((k) => !k.archived)
  const interests = new Set(s.prefs.interests)
  const recent: Record<string, number> = {}
  const last: Record<string, string> = {}
  const from = addDays(today, -14)
  for (const c of s.completions) {
    const k = completionCategory(c, s)
    if (!k) continue
    if (c.date >= from) recent[k] = (recent[k] ?? 0) + 1
    if (!last[k] || c.date > last[k]) last[k] = c.date
  }
  const goals = new Set<CategoryKey>()
  for (const c of Object.values(s.campaigns)) {
    if (campaignProgress(c, s.completions).done) continue
    const k = CAMPAIGN_TEMPLATES.find((t) => t.key === c.template)?.cat ?? categoryFor(c.title)
    if (k) goals.add(k)
  }
  for (const q of Object.values(s.quests)) if (q.tier === 'main' && !q.archived) { const k = categoryFor(q.title); if (k) goals.add(k) }

  const mine = new Set(Object.values(s.quests).filter((q) => !q.archived).flatMap((q) => [q.templateId ?? '', q.title.toLowerCase()]))
  const doneTpl = new Set(s.completions.map((c) => c.questId).filter((q) => q.startsWith('tpl:')).map((q) => q.slice(4)))
  const skip = new Set(opts.exclude ?? [])

  const scored = LIBRARY
    .filter((t) => !skip.has(t.id) && !mine.has(t.id) && !mine.has(t.title.toLowerCase()) && (!opts.maxMinutes || t.minutes <= opts.maxMinutes))
    .map((t): Recommendation => {
      const cat = categoryByKey[t.cat]
      const skill = skillForCategory(t.cat, skills)
      const quiet = last[t.cat] ? daysBetween(last[t.cat], today) : undefined
      let score = hash(today + t.id) * 1.6
      let reason = `Something new: ${cat.short}`
      if (skill) { score += 3; reason = `For your ${skill.name} skill` }
      if (interests.has(t.cat)) { score += 2.2; if (!skill) reason = 'From your interests' }
      if (recent[t.cat]) { score += Math.min(1.4, recent[t.cat] * 0.2); if (recent[t.cat] >= 4) reason = `You are on a roll with ${cat.short}` }
      if (skill && quiet !== undefined && quiet >= 5) { score += 1.6; reason = `${skill.name} has been quiet for ${quiet} days` }
      if (goals.has(t.cat)) { score += 1.8; reason = 'Moves your campaign forward' }
      if (doneTpl.has(t.id)) score -= 1.2
      return { template: t, score, reason }
    })
    .sort((a, b) => b.score - a.score)

  // keep variety: at most two per category until the list is full
  const out: Recommendation[] = []
  const limit = opts.limit ?? 8
  const per: Record<string, number> = {}
  for (const cap of [2, 99]) for (const r of scored) {
    if (out.length >= limit) return out
    if (out.includes(r) || (per[r.template.cat] ?? 0) >= cap) continue
    per[r.template.cat] = (per[r.template.cat] ?? 0) + 1
    out.push(r)
  }
  return out
}
