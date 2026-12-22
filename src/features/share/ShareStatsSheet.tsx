import { useGameStore } from '../../store/useGameStore'
import { totalXp, skillXpMap } from '../../domain/progress'
import { levelFromXp } from '../../domain/levels'
import { longestStreak } from '../../domain/streaks'
import { defeatedBossIds } from '../../domain/bosses'
import { chartedRegions } from '../../domain/map'
import { usePlayerLook } from '../../components/ui/PlayerParts'
import { shareCardSvg } from '../../lib/shareCard'
import { ShareSheet, useCardLook } from './ShareSheet'

export function ShareStatsSheet({ onClose }: { onClose: () => void }) {
  const s = useGameStore()
  const me = usePlayerLook()
  const look = useCardLook()
  const xp = totalXp(s), info = levelFromXp(xp), sx = skillXpMap(s.completions)
  const fav = Object.values(s.skills).sort((a, b) => (sx[b.id] ?? 0) - (sx[a.id] ?? 0))[0]
  const title = me.titleOf(info.level), best = longestStreak(s.completions, s.restDays)
  const svg = shareCardSvg({ look, name: me.name, title, level: info.level, totalXp: xp, progress: info.progress, streakBest: best, quests: s.completions.length, bosses: defeatedBossIds(s).length, regions: chartedRegions(s).length, favourite: fav && (sx[fav.id] ?? 0) > 0 ? fav.name : undefined, sample: s.mode === 'showcase' })
  return <ShareSheet svg={svg} title="Share my stats" file="level-up-card.png" onClose={onClose} alt={`Stats card for ${me.name}, level ${info.level}`} text={`${me.name} is level ${info.level} (${title}) on Level Up, with a best streak of ${best} days.`} />
}
