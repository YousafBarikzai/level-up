import { useEffect, useMemo, useState } from 'react'
import { Download, Share2, Link2 } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { totalXp } from '../../domain/progress'
import { levelFromXp, rankForLevel } from '../../domain/levels'
import { longestStreak } from '../../domain/streaks'
import { skillXpMap } from '../../domain/progress'
import { bossProgress } from '../../domain/bosses'
import { novaStage, NOVA_PALETTES } from '../../domain/cosmetics'
import { cardToPng, shareCardSvg, type CardData } from '../../lib/shareCard'
import { copyText, shareText } from '../../lib/share'

export function useCardData(): CardData | null {
  const st = useGameStore()
  return useMemo(() => {
    if (!st.profile) return null
    const xp = totalXp(st)
    const lv = levelFromXp(xp).level
    const sx = skillXpMap(st.completions)
    const fav = Object.values(st.skills).sort((a, b) => (sx[b.id] ?? 0) - (sx[a.id] ?? 0))[0]
    const stage = novaStage(lv)
    return {
      name: st.profile.name, rank: rankForLevel(lv), level: lv, totalXp: xp, streakBest: longestStreak(st.completions), quests: st.completions.length,
      favourite: fav && (sx[fav.id] ?? 0) > 0 ? fav.name : undefined,
      bosses: Object.values(st.bosses).filter((b) => bossProgress(b, st).defeated).length, badges: st.seenBadges.length,
      stage: stage.stage, skin: st.cosmetics.nova, novaName: stage.name, accent: NOVA_PALETTES[st.cosmetics.nova]?.accent ?? '#7C5CFF', sample: st.mode === 'showcase',
    }
  }, [st])
}

export function ShareStatsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useCardData()
  const toast = useUiStore((s) => s.pushToast)
  const [busy, setBusy] = useState(false)
  const svg = useMemo(() => (data ? shareCardSvg(data) : ''), [data])
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!open || !svg) return
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [open, svg])

  const png = () => cardToPng(svg)
  const download = async () => {
    setBusy(true)
    try {
      const b = await png()
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'level-up-card.png'
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      toast({ kind: 'info', title: 'Card saved', subtitle: 'Check your downloads' }, 2800)
    } catch { toast({ kind: 'error', title: 'Could not create the image' }, 3000) }
    setBusy(false)
  }
  const share = async () => {
    setBusy(true)
    try {
      const b = await png()
      const file = new File([b], 'level-up-card.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My Level Up stats', text: `${data?.name}: level ${data?.level} on Level Up` })
      } else {
        const o = await shareText({ title: 'My Level Up stats', text: `${data?.name} is level ${data?.level} (${data?.rank}) on Level Up with a ${data?.streakBest}-day best streak.`, url: location.href.split('#')[0] })
        if (o === 'copied') toast({ kind: 'info', title: 'Copied to clipboard' }, 2400)
      }
    } catch (e) { if ((e as DOMException)?.name !== 'AbortError') await download() }
    setBusy(false)
  }
  const copy = async () => {
    const o = await copyText(`${data?.name} is level ${data?.level} (${data?.rank}) on Level Up. ${location.href.split('#')[0]}`)
    toast({ kind: o === 'failed' ? 'error' : 'info', title: o === 'failed' ? 'Could not copy' : 'Link copied' }, 2200)
  }
  return (
    <Sheet open={open} onClose={onClose} title="Share my stats"
      footer={<div className="grid grid-cols-[1fr_auto_auto] gap-2.5">
        <Button size="lg" onClick={share} disabled={busy}><Share2 size={18} /> Share</Button>
        <Button size="lg" variant="secondary" onClick={download} disabled={busy} aria-label="Download image"><Download size={18} /></Button>
        <Button size="lg" variant="secondary" onClick={copy} aria-label="Copy link"><Link2 size={18} /></Button>
      </div>}>
      {preview && <img src={preview} alt={`Stats card for ${data?.name}, level ${data?.level}`} className="mx-auto w-full max-w-[300px] rounded-[18px] border border-line-strong" />}
      <p className="mt-3 text-center text-[0.8125rem] text-ink3">Shares as an image on supported phones. Otherwise it downloads or copies a link.</p>
    </Sheet>
  )
}
