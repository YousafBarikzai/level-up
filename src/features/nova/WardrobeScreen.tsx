import { useState } from 'react'
import { Lock, MessageCircle, Shuffle } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { IconButton } from '../../components/ui/primitives'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { LiveNova, Nova, useNovaLook } from '../../components/fx/Nova'
import { usePlayerLook } from '../../components/ui/PlayerParts'
import { Balance, CollectionNav } from './CollectionNav'
import { Dresser } from './Dresser'
import { itemsIn, NOVA_SLOTS, owns } from '../../domain/items'
import { NOVA_LINES, NOVA_STAGES, novaStage } from '../../domain/cosmetics'
import { totalXp } from '../../domain/progress'
import { levelFromXp } from '../../domain/levels'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import type { NovaMood } from '../../store/useUiStore'

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const FORM_NAME: Record<string, string> = { nova: 'Nova', kit: 'Kit', sage: 'Sage', drake: 'Drake' }

export function WardrobeScreen() {
  const me = usePlayerLook()
  const look = useNovaLook()
  const level = useGameStore((s) => levelFromXp(totalXp(s)).level)
  const nova = useUiStore((s) => s.nova)
  const react = useUiStore((s) => s.novaReact)
  const talk = useUiStore((s) => s.openTalk)
  const [bump, setBump] = useState(0)
  const [stagePeek, setStagePeek] = useState<number | null>(null)
  const surprise = () => {
    const g = useGameStore.getState()
    for (const slot of ['head', 'face', 'neck', 'back', 'fx', 'nova'] as const) {
      const mine = itemsIn(slot).filter((i) => owns(g, i.id) && i.key !== 'custom').map((i) => i.key)
      g.equip(slot, pick(slot === 'nova' ? mine : [...mine, '']))
    }
    setBump((n) => n + 1)
    react(pick<NovaMood>(['wink', 'proud', 'love']), pick(NOVA_LINES.equip), 2600)
  }
  return (
    <Screen title="Nova" right={<Balance />}>
      <CollectionNav />
      <Dresser slots={NOVA_SLOTS}
        onEquip={() => react(pick<NovaMood>(['happy', 'proud', 'love', 'wink']), pick(NOVA_LINES.equip), 2400)}
        extra={(slot) => (slot === 'nova' ? <ColourMixer /> : null)}
        stage={(trial, pop) => (
          <section aria-label="Preview" className="sticky top-0 z-20 h-[min(264px,34dvh)] min-h-[216px] overflow-hidden rounded-[20px] shadow-[0_10px_24px_rgba(5,7,16,.85)]" style={{ background: sceneGround(me.bg) }}>
            <div className="absolute inset-0"><Scene name={me.bg} drift={false} /></div>
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
            <div key={`${pop}-${bump}`} className={`absolute inset-x-0 bottom-9 flex justify-center ${pop + bump ? 'equip-pop' : ''}`}>
              <LiveNova size={184} say over={{ ...(trial ? { [trial.slot]: trial.key } : {}), ...(stagePeek ? { stage: stagePeek } : {}) }} />
            </div>
            {pop + bump > 0 && <span key={`r${pop}-${bump}`} aria-hidden="true" className="equip-ring pointer-events-none absolute bottom-[70px] left-1/2 h-28 w-28 rounded-full" />}
            <p className="absolute bottom-3 left-4 text-[0.9375rem] font-bold">{FORM_NAME[look.form] ?? 'Nova'} <span className="num font-semibold text-gold">{NOVA_STAGES[(stagePeek ?? look.stage) - 1].name}</span></p>
            {nova.line && <p key={nova.key} className="absolute left-1/2 top-3 max-w-[80%] -translate-x-1/2 rounded-[12px] bg-[#F4F5FF] px-3 py-1.5 text-center text-[0.8125rem] font-semibold text-[#1a1d33]">{nova.line}</p>}
            <IconButton label="Talk to Nova" onClick={() => talk()} className="!absolute bottom-1.5 right-14 bg-black/45 !text-ink"><MessageCircle size={18} /></IconButton>
            <IconButton label="Surprise me" onClick={surprise} className="!absolute bottom-1.5 right-2 bg-black/45 !text-ink"><Shuffle size={18} /></IconButton>
          </section>
        )} />
      <section aria-label="Evolution" className="mt-8">
        <h2 className="text-[1.0625rem] font-bold">Evolution</h2>
        <p className="mb-3 text-[0.8125rem] text-ink2">Nova grows with your level. Tap a stage to see it above.</p>
        <ol className="grid grid-cols-5 gap-1">
          {NOVA_STAGES.map((s) => {
            const got = level >= s.from
            return (
              <li key={s.stage}><button type="button" aria-label={`${s.name}, ${got ? 'reached' : `from level ${s.from}`}. Preview`} aria-pressed={stagePeek === s.stage}
                onClick={() => setStagePeek(stagePeek === s.stage ? null : s.stage)} className="press flex w-full flex-col items-center rounded-[12px] py-2" style={stagePeek === s.stage ? { background: 'var(--color-s3)' } : undefined}>
                <span className="still" aria-hidden="true" style={got ? undefined : { filter: 'brightness(.25) saturate(.3)' }}><Nova size={52} {...look} stage={s.stage} head="" face="" neck="" back="" fx="" /></span>
                <span className={`mt-1 text-[0.75rem] font-semibold ${novaStage(level).stage === s.stage ? 'text-gold' : got ? '' : 'text-ink3'}`}>{s.name}</span>
                <span className="num flex items-center gap-0.5 text-[0.6875rem] text-ink3">{!got && <Lock size={9} />}Lv {s.from}</span>
              </button></li>
            )
          })}
        </ol>
      </section>
    </Screen>
  )
}

const DEFAULT = { accent: '#7C5CFF', accent2: '#FFD0DE', body: '#F4F5FF' }
function ColourMixer() {
  const custom = useGameStore((s) => s.cosmetics.custom) ?? DEFAULT
  const active = useGameStore((s) => s.cosmetics.nova === 'custom')
  const set = useGameStore((s) => s.setNovaColors)
  return (
    <div className="flex min-h-[60px] items-center gap-4">
      <p className="flex-1 text-[0.8125rem] text-ink2">{active ? 'Wearing your own mix.' : 'Mix your own colours.'}</p>
      {([['body', 'Body'], ['accent', 'Glow'], ['accent2', 'Spark']] as const).map(([k, l]) => (
        <label key={k} className="flex flex-col items-center gap-1 text-[0.75rem] font-medium text-ink2">
          <input type="color" value={custom[k]} onChange={(e) => set({ ...custom, [k]: e.target.value })} className="colour-dot h-11 w-11 cursor-pointer" />{l}
        </label>
      ))}
    </div>
  )
}
