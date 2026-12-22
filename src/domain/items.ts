import type { CosmeticSlot, GameState } from './types'
import { levelFromXp } from './levels'
import { skillXpMap, totalXp } from './progress'
import { longestStreak } from './streaks'
import { unlockedMilestones, MILESTONES } from './milestones'
import { BOSS_TEMPLATES, defeatedBossIds } from './bosses'
import { completedCampaignIds } from './campaigns'
import { chartedRegions, REGIONS } from './map'
import { treeUnlockCount } from './trees'

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'
export type Unlock =
  | { kind: 'free' } | { kind: 'plus' }
  | { kind: 'shop'; coins: number }
  | { kind: 'level'; n: number } | { kind: 'streak'; n: number } | { kind: 'skill'; n: number }
  | { kind: 'milestone'; id: string } | { kind: 'boss'; key: string } | { kind: 'bosses'; n: number }
  | { kind: 'campaigns'; n: number } | { kind: 'region'; key: string } | { kind: 'nodes'; n: number }

export interface Item {
  id: string // `${slot}:${key}`
  slot: CosmeticSlot
  key: string
  name: string
  rarity: Rarity
  collection: string
  unlock: Unlock
}

export const SLOT_LABEL: Record<CosmeticSlot, string> = {
  theme: 'Colour theme', nova: 'Colours', form: 'Form', head: 'Head', face: 'Face', neck: 'Neck', back: 'Back', fx: 'Aura', idle: 'Mood',
  paint: 'Paint', finish: 'Material', engine: 'Engine', wings: 'Wings', shield: 'Shield', cockpit: 'Cockpit',
  bg: 'Backdrop', frame: 'Frame', plate: 'Nameplate', emblem: 'Emblem', title: 'Title', xpbar: 'XP bar', celebrate: 'Celebration',
}
/** Slots that can be left empty. */
export const OPTIONAL_SLOTS: CosmeticSlot[] = ['head', 'face', 'neck', 'back', 'fx', 'emblem']
export const ACCESSORY_SLOTS: CosmeticSlot[] = ['head', 'face', 'neck', 'back', 'fx']
export const NOVA_SLOTS: CosmeticSlot[] = ['head', 'face', 'neck', 'back', 'fx', 'form', 'nova', 'idle']
export const SHIP_SLOTS: CosmeticSlot[] = ['paint', 'finish', 'engine', 'wings', 'shield', 'cockpit']
export const PLAYER_SLOTS: CosmeticSlot[] = ['bg', 'frame', 'plate', 'title', 'emblem', 'xpbar', 'theme', 'celebrate']

const U: Record<string, (v: string) => Unlock> = {
  free: () => ({ kind: 'free' }), plus: () => ({ kind: 'plus' }), shop: (v) => ({ kind: 'shop', coins: +v }), level: (v) => ({ kind: 'level', n: +v }),
  streak: (v) => ({ kind: 'streak', n: +v }), skill: (v) => ({ kind: 'skill', n: +v }), ms: (v) => ({ kind: 'milestone', id: v }), boss: (v) => ({ kind: 'boss', key: v }),
  bosses: (v) => ({ kind: 'bosses', n: +v }), camps: (v) => ({ kind: 'campaigns', n: +v }), region: (v) => ({ kind: 'region', key: v }), nodes: (v) => ({ kind: 'nodes', n: +v }),
}
const RAR: Record<string, Rarity> = { c: 'common', r: 'rare', e: 'epic', l: 'legendary' }

// slot | key | name | rarity | collection | unlock[=value]
const RAW = `
head|sprout|Little Sprout|c|Wildwood|level=2
head|beanie|Cosy Beanie|c|Cosy Corner|shop=60
head|headphones|Focus Headphones|r|Cosy Corner|shop=90
head|scholar|Scholar's Cap|r|Scholars|boss=revision-titan
head|cadet|Cadet Helmet|c|Deep Field|ms=quests-10
head|aegis|Aegis Helm|e|Dawn Order|boss=consistency-guardian
head|stargazer|Stargazer Helmet|r|Deep Field|shop=140
head|horns|Golem Horns|e|The Forge|boss=comfort-golem
head|frost|Frost Crown|e|Deep Field|bosses=3
head|dawn|Dawn Crown|l|Dawn Order|level=15
face|goggles|Workshop Goggles|c|The Forge|shop=70
face|neon|Neon Visor|r|Deep Field|shop=110
face|gold|Champion Visor|e|Dawn Order|ms=streak-7
face|monocle|Storyteller's Monocle|r|Scholars|camps=1
face|shades|Midnight Shades|r|Cosy Corner|boss=midnight-moth
neck|scarf|Ember Scarf|c|Cosy Corner|shop=50
neck|aurora|Aurora Scarf|r|Wildwood|ms=streak-3
neck|bow|Tiny Bow Tie|c|Scholars|shop=40
neck|medal|Ten-Quest Medal|c|Dawn Order|ms=quests-10
neck|badge|Specialist's Badge|r|Scholars|skill=5
back|feather|Feather Wings|r|Wildwood|region=woods
back|cape|Hero's Cape|r|Dawn Order|shop=150
back|jetpack|Pocket Jetpack|e|Deep Field|shop=220
back|dragon|Wyrm Wings|l|The Forge|boss=chaos-wyrm
back|crystal|Crystal Wings|e|Deep Field|region=scholars
fx|fireflies|Fireflies|r|Wildwood|shop=100
fx|snow|First Snow|r|Cosy Corner|shop=100
fx|bubbles|Siren's Bubbles|r|Deep Field|boss=scroll-siren
fx|moons|Twin Moons|e|Deep Field|camps=2
fx|runes|Hydra Runes|e|Scholars|boss=distraction-hydra
fx|embers|Undying Embers|l|The Forge|ms=streak-30
form|nova|Nova|c|Companions|free
form|kit|Kit the Fox|r|Companions|level=6
form|sage|Sage the Owl|e|Companions|camps=1
form|drake|Drake the Dragonling|l|Companions|shop=300
nova|aurora|Aurora|c|Originals|free
nova|ember|Ember|r|Originals|level=8
nova|tide|Tide|r|Originals|streak=7
nova|moss|Moss|c|Wildwood|shop=60
nova|rose|Rose|c|Cosy Corner|shop=60
nova|slate|Moonstone|r|Deep Field|level=12
nova|void|Void|e|Plus preview|plus
nova|solar|Solar|e|Plus preview|plus
nova|custom|Your own mix|c|Originals|free
idle|float|Easy Float|c|Originals|free
idle|bounce|Little Bounce|c|Cosy Corner|ms=first-quest
idle|sway|Daydream Sway|c|Wildwood|shop=40
idle|spin|Victory Spin|r|Dawn Order|bosses=1
bg|midnight|Midnight|c|Originals|free
bg|camp|Lantern Moon|c|Cosy Corner|region=camp
bg|woods|Whisperwood|r|Wildwood|region=woods
bg|scholars|Scholar's Reach|r|Scholars|region=scholars
bg|ridge|Iron Belt|e|The Forge|region=ridge
bg|nebula|Nebula|r|Deep Field|shop=130
bg|dawn|Dawn Star|l|Dawn Order|region=summit
frame|ring|Plain Ring|c|Originals|free
frame|hex|Hexguard|c|Dawn Order|level=3
frame|laurel|Laurel|r|Dawn Order|ms=player-5
frame|flame|Streakfire|e|The Forge|streak=14
frame|circuit|Circuit|r|Deep Field|shop=110
frame|crown|Sovereign|l|Dawn Order|level=20
plate|plain|Plain|c|Originals|free
plate|steel|Brushed Steel|c|The Forge|shop=50
plate|aurora|Northern Light|r|Wildwood|shop=90
plate|ink|Ink and Paper|r|Scholars|nodes=5
plate|gold|Gilded|e|Dawn Order|level=10
emblem|Leaf|Wildwood Leaf|c|Wildwood|nodes=1
emblem|BookOpen|Open Book|c|Scholars|shop=40
emblem|Shield|Boss Breaker's Shield|r|Dawn Order|bosses=1
emblem|Rocket|Rocket|r|Deep Field|shop=80
emblem|Flame|Eternal Flame|e|The Forge|streak=21
emblem|Crown|Crown|l|Dawn Order|level=25
title|rank|Your rank|c|Originals|free
title|Trailblazer|Trailblazer|c|Wildwood|ms=first-quest
title|Boss Breaker|Boss Breaker|r|Dawn Order|bosses=1
title|Titan Slayer|Titan Slayer|r|Scholars|boss=revision-titan
title|Storyteller|Storyteller|r|Scholars|camps=1
title|Quiet Achiever|Quiet Achiever|r|Cosy Corner|shop=80
title|Cartographer|Cartographer|e|Wildwood|region=scholars
title|Branch Keeper|Branch Keeper|e|Wildwood|nodes=12
title|Centurion|Centurion|e|Dawn Order|ms=quests-100
title|Unstoppable|Unstoppable|l|The Forge|ms=streak-30
xpbar|ascent|Ascent|c|Originals|free
xpbar|segments|Power Cells|c|Deep Field|level=4
xpbar|lava|Molten|r|The Forge|shop=70
xpbar|stars|Constellation|r|Deep Field|shop=100
xpbar|vine|Living Vine|e|Wildwood|nodes=8
celebrate|rays|Golden Rays|c|Originals|free
celebrate|petals|Falling Petals|r|Wildwood|shop=120
celebrate|meteors|Meteor Shower|e|Deep Field|shop=180
celebrate|lanterns|Sky Lanterns|e|Cosy Corner|level=10
theme|aurora|Aurora|c|Originals|free
theme|ember|Ember|r|The Forge|level=8
theme|tide|Tide|r|Deep Field|streak=7
theme|moss|Moss|c|Wildwood|shop=80
theme|rose|Rose|c|Cosy Corner|shop=80
theme|void|Void|e|Plus preview|plus
theme|solar|Solar|e|Plus preview|plus
paint|comet|Comet White|c|Shipyard|free
paint|dusk|Dusk Violet|c|Shipyard|level=2
paint|ember|Ember Red|c|Shipyard|shop=40
paint|tide|Deep Tide|c|Shipyard|shop=40
paint|moss|Whisper Green|r|Voyager|region=woods
paint|rose|Nebula Rose|r|Voyager|region=bloom
paint|night|Nightrunner|r|Shipyard|streak=10
paint|gold|Dawn Gold|l|Voyager|region=summit
paint|custom|Your own paint|c|Shipyard|free
finish|satin|Satin|c|Shipyard|free
finish|carbon|Carbon Weave|r|Shipyard|shop=90
finish|chrome|Mirror Chrome|e|Shipyard|shop=200
finish|crystal|Living Crystal|e|Deep Signal|region=veil
finish|gilded|Gilded Edge|l|Shipyard|level=24
engine|pulse|Pulse Drive|c|Shipyard|free
engine|ion|Ion Ring|r|Shipyard|shop=80
engine|fusion|Fusion Bell|r|Voyager|region=ridge
engine|solar|Solar Forge|e|Voyager|bosses=5
engine|comet|Comet Heart|l|Deep Signal|region=cradle
wings|swept|Swept Wings|c|Shipyard|free
wings|delta|Delta Wings|c|Shipyard|level=5
wings|manta|Manta Wings|r|Shipyard|shop=120
wings|dragonfly|Dragonfly Wings|r|Voyager|nodes=10
wings|blade|Forward Blades|e|Shipyard|boss=distraction-hydra
wings|phoenix|Phoenix Wings|l|Deep Signal|ms=streak-30
shield|halo|Halo|c|Shipyard|free
shield|hex|Hex Lattice|r|Shipyard|shop=80
shield|petal|Petal Ward|r|Voyager|camps=1
shield|aegis|Aegis Plates|e|Shipyard|boss=consistency-guardian
shield|aurora|Aurora Veil|e|Deep Signal|camps=3
cockpit|dome|Glass Dome|c|Shipyard|free
cockpit|visor|Racer Visor|c|Shipyard|shop=60
cockpit|spire|Spire Canopy|r|Voyager|region=relay
cockpit|panorama|Panorama Deck|r|Shipyard|shop=130
cockpit|prism|Prism Bridge|e|Voyager|region=harbour
`
export const ITEMS: Item[] = RAW.trim().split('\n').map((l) => {
  const [slot, key, name, rar, collection, un] = l.split('|')
  const [k, v = ''] = un.split('=')
  return { id: `${slot}:${key}`, slot: slot as CosmeticSlot, key, name, rarity: RAR[rar], collection, unlock: U[k](v) }
})
export const itemById = new Map(ITEMS.map((i) => [i.id, i]))
export const itemsIn = (slot: CosmeticSlot) => ITEMS.filter((i) => i.slot === slot)
export const COLLECTIONS = [...new Set(ITEMS.map((i) => i.collection))]
export const RARITY_COLOR: Record<Rarity, string> = { common: '#A3A9C2', rare: '#5BA8FF', epic: '#C792FF', legendary: '#F5C451' }

export function unlockHint(i: Item): string {
  const u = i.unlock
  switch (u.kind) {
    case 'free': return 'Yours from the start'
    case 'plus': return 'Plus preview (demo mode)'
    case 'shop': return `${u.coins} coins in the shop`
    case 'level': return `Reach level ${u.n}`
    case 'streak': return `Reach a ${u.n}-day streak`
    case 'skill': return `Reach level ${u.n} in any skill`
    case 'milestone': return MILESTONES.find((m) => m.id === u.id)?.description ?? 'Reach a milestone'
    case 'boss': return `Defeat ${BOSS_TEMPLATES.find((b) => b.key === u.key)?.name ?? 'its boss'}`
    case 'bosses': return u.n === 1 ? 'Defeat any boss' : `Defeat ${u.n} bosses`
    case 'campaigns': return u.n === 1 ? 'Finish a campaign' : `Finish ${u.n} campaigns`
    case 'region': return `Chart ${REGIONS.find((r) => r.key === u.key)?.name ?? 'its region'}`
    case 'nodes': return u.n === 1 ? 'Unlock a skill tree node' : `Unlock ${u.n} skill tree nodes`
  }
}

/** Items whose rule is satisfied right now (never shop or Plus items: those are bought or previewed). */
export function earnedItemIds(s: GameState): string[] {
  const level = levelFromXp(totalXp(s)).level
  const streak = longestStreak(s.completions, s.restDays)
  const skill = Math.max(1, ...Object.values(skillXpMap(s.completions)).map((x) => levelFromXp(x).level))
  const ms = new Set(unlockedMilestones(s))
  const beaten = defeatedBossIds(s).map((id) => s.bosses[id])
  const beatenKeys = new Set(beaten.map((b) => b.template))
  const camps = completedCampaignIds(s).length
  const regions = new Set(chartedRegions(s))
  const nodes = treeUnlockCount(s.trees)
  return ITEMS.filter(({ unlock: u }) => {
    switch (u.kind) {
      case 'free': return true
      case 'level': return level >= u.n
      case 'streak': return streak >= u.n
      case 'skill': return skill >= u.n
      case 'milestone': return ms.has(u.id)
      case 'boss': return beatenKeys.has(u.key)
      case 'bosses': return beaten.length >= u.n
      case 'campaigns': return camps >= u.n
      case 'region': return regions.has(u.key)
      case 'nodes': return nodes >= u.n
      default: return false
    }
  }).map((i) => i.id)
}

export function owns(s: Pick<GameState, 'unlocked' | 'plusDemo'>, id: string): boolean {
  const i = itemById.get(id)
  if (!i) return false
  return i.unlock.kind === 'free' || (i.unlock.kind === 'plus' ? s.plusDemo : s.unlocked.includes(id))
}
/** The key to draw for a slot: falls back when the equipped item is not owned (e.g. Plus demo switched off). */
export function equipped(s: Pick<GameState, 'unlocked' | 'plusDemo' | 'cosmetics'>, slot: CosmeticSlot): string {
  const key = s.cosmetics[slot]
  if (!key || owns(s, `${slot}:${key}`)) return key ?? ''
  return DEFAULT_LOADOUT[slot]
}
export const DEFAULT_LOADOUT: Record<CosmeticSlot, string> = {
  theme: 'aurora', nova: 'aurora', form: 'nova', head: '', face: '', neck: '', back: '', fx: '', idle: 'float',
  paint: 'comet', finish: 'satin', engine: 'pulse', wings: 'swept', shield: 'halo', cockpit: 'dome',
  bg: 'midnight', frame: 'ring', plate: 'plain', emblem: '', title: 'rank', xpbar: 'ascent', celebrate: 'rays',
}
