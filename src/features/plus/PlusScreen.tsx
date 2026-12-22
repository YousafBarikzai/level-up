import { Check, Minus, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Button, Switch } from '../../components/ui/primitives'
import { MyNova } from '../../components/fx/Nova'
import { BossArt } from '../../components/ui/BossArt'
import { useGameStore } from '../../store/useGameStore'

const ROWS: [string, boolean, boolean | 'soon'][] = [
  ['Missions, skills, streaks, XP and levels', true, true],
  ['Mission library, campaigns and skill trees', true, true],
  ['Bosses, weekly bosses and the whole galaxy', true, true],
  ['Wardrobe, studio and coin shop', true, true],
  ['Statistics and weekly reports', true, true],
  ['Friend challenges and backups', true, true],
  ['Void and Solar looks', false, true],
  ['The Plateau, an elite boss', false, true],
  ['Cloud sync', false, 'soon'],
  ['Multiplayer leagues', false, 'soon'],
]
const Cell = ({ v }: { v: boolean | 'soon' }) => v === 'soon' ? <span className="text-[0.75rem] font-medium text-ink3">Planned</span> : v ? <Check size={18} className="text-emerald" role="img" aria-label="Included" /> : <Minus size={18} className="text-ink3" role="img" aria-label="Not included" />

/** A labelled product preview. It sells nothing and collects nothing. */
export function PlusScreen() {
  const nav = useNavigate()
  const demo = useGameStore((s) => s.plusDemo)
  const set = useGameStore((s) => s.setPlusDemo)
  return (
    <Screen title="Level Up Plus" back glow="#F5C451">
      <p className="text-center"><span className="inline-block rounded-full bg-gold/15 px-3 py-1 text-[0.8125rem] font-semibold text-gold">Product preview</span></p>
      <div className="mt-2 flex items-end justify-center" aria-label="Preview of Plus looks" role="img">
        <span className="-mr-3"><MyNova size={104} over={{ skin: 'void' }} mood="wink" /></span><MyNova size={136} over={{ skin: 'solar' }} mood="proud" /><span className="-ml-4"><BossArt art="elite" color="#E56BFF" size={112} /></span>
      </div>
      <p className="mx-auto mt-3 max-w-[34ch] text-center text-ink2">What a premium tier could add one day. The game itself stays free.</p>
      <div className="mt-6 flex items-center justify-between gap-3 border-y border-line py-4">
        <div><p className="font-semibold">Premium demo mode</p><p className="text-[0.8125rem] text-ink2">Try the extras on this device. Switch off any time.</p></div>
        <Switch label="Premium demo mode" checked={demo} onChange={set} />
      </div>
      {demo && <div className="mt-4 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => nav('/nova')}>Try the looks</Button><Button variant="secondary" className="flex-1" onClick={() => nav('/bosses')}>Find the elite boss</Button></div>}
      <table className="mt-6 w-full text-[0.875rem]" aria-label="Free versus Plus">
        <thead><tr className="text-[0.8125rem]"><td /><th scope="col" className="w-14 pb-2 font-semibold text-ink2">Free</th><th scope="col" className="w-16 pb-2 font-semibold text-gold">Plus</th></tr></thead>
        <tbody>{ROWS.map(([l, f, p]) => <tr key={l} className="border-t border-line"><th scope="row" className="py-3 pr-2 text-left font-medium">{l}</th><td><span className="flex justify-center"><Cell v={f} /></span></td><td><span className="flex justify-center"><Cell v={p} /></span></td></tr>)}</tbody>
      </table>
      <p className="mt-6 flex gap-2.5 text-[0.8125rem] text-ink2" role="note"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald" aria-hidden="true" /><span><b className="text-ink">Nothing is for sale.</b> No payment is taken, no card details are asked for, and this is not a subscription.</span></p>
    </Screen>
  )
}
