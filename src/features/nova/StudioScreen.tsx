import { useEffect, useState } from 'react'
import { Pencil } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { IconButton } from '../../components/ui/primitives'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { FramedAvatar, Nameplate, usePlayerLook } from '../../components/ui/PlayerParts'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { CelebrateFx } from '../../components/fx/CelebrationHost'
import { MyNova } from '../../components/fx/Nova'
import { Balance, CollectionNav } from './CollectionNav'
import { Dresser } from './Dresser'
import { EditProfileSheet } from '../profile/EditProfile'
import { equipped, PLAYER_SLOTS, type Item } from '../../domain/items'
import { isMilestoneLevel, levelFromXp, rankForLevel } from '../../domain/levels'
import { totalXp } from '../../domain/progress'
import { useGameStore } from '../../store/useGameStore'

/** The player's own card, dressed live. */
export function StudioScreen() {
  const [edit, setEdit] = useState(false)
  return (
    <Screen title="Studio" back right={<Balance />}>
      <CollectionNav />
      <Dresser slots={PLAYER_SLOTS} stage={(trial, pop) => <PlayerCardStage trial={trial} pop={pop} onEdit={() => setEdit(true)} />} />
      {edit && <EditProfileSheet open onClose={() => setEdit(false)} />}
    </Screen>
  )
}

function PlayerCardStage({ trial, pop, onEdit }: { trial: Item | null; pop: number; onEdit: () => void }) {
  const me = usePlayerLook()
  const info = levelFromXp(useGameStore(totalXp))
  const theme = useGameStore((s) => equipped(s, 'theme'))
  const celebrate = useGameStore((s) => equipped(s, 'celebrate'))
  const v = { ...me, ...(trial ? { [trial.slot]: trial.key } : {}) } as typeof me
  const title = trial?.slot === 'title' ? (trial.key === 'rank' ? rankForLevel(info.level) : trial.key) : me.titleOf(info.level)
  const [show, setShow] = useState(0)
  useEffect(() => {
    if (trial?.slot !== 'theme') return
    document.documentElement.dataset.theme = trial.key
    return () => { document.documentElement.dataset.theme = theme }
  }, [trial, theme])
  // celebration effects play for a moment when tried on or equipped
  const cel = trial?.slot === 'celebrate' ? trial.key : celebrate
  useEffect(() => { if (cel !== celebrate || pop) setShow((n) => n + 1) }, [cel, celebrate, pop])
  useEffect(() => { if (!show) return; const t = setTimeout(() => setShow(0), 3400); return () => clearTimeout(t) }, [show])
  return (
    <section aria-label="Preview" className="sticky top-0 z-20 h-[min(264px,34dvh)] min-h-[216px] overflow-hidden rounded-[20px] shadow-[0_10px_24px_rgba(5,7,16,.85)]" style={{ background: sceneGround(v.bg) }}>
      <div className="absolute inset-0"><Scene name={v.bg} drift={false} /></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
      {show > 0 && <div key={show} className="absolute inset-0 overflow-hidden"><CelebrateFx kind={cel} /></div>}
      <div className="absolute right-3 top-14 opacity-95"><MyNova size={92} /></div>
      <IconButton label="Change name and avatar" onClick={onEdit} className="!absolute right-2 top-2 bg-black/45 !text-ink"><Pencil size={17} /></IconButton>
      <div key={pop} className={`absolute inset-x-4 bottom-4 ${pop ? 'equip-pop' : ''}`}>
        <FramedAvatar icon={v.icon} color={v.color} frame={v.frame} emblem={v.emblem} size={92} />
        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0"><Nameplate plate={v.plate} className="text-[1.25rem] font-bold leading-tight">{v.name}</Nameplate><p className="num mt-1 text-[0.875rem] font-semibold text-gold">{title}</p></div>
          <LevelCrest level={info.level} size={52} gold={isMilestoneLevel(info.level)} />
        </div>
        <div className="mt-2.5"><AscentBar value={Math.max(0.25, info.progress)} size="lg" skin={v.xpbar} label="XP bar preview" /></div>
      </div>
    </section>
  )
}
