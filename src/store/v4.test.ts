import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from './useGameStore'
import { emptyState, migrate, SCHEMA_VERSION } from './migrations'
import { addDays, toLocalDate } from '../domain/dates'
import { totalXp } from '../domain/progress'
import { xpToReach } from '../domain/levels'
import { coinBalance } from '../domain/coins'
import { autoRestDays } from '../domain/streaks'
import { missionCoins } from '../domain/missions'
import { REGIONS, regionViews, ROUTES, signalKey } from '../domain/map'
import { SHIP_CLASSES, shipClass, SYSTEMS, systemValue, upgradeCost } from '../domain/ship'
import { currentObjective, nextUnlocks } from '../domain/objective'
import { topics } from '../domain/talk'
import { buildShowcaseState } from '../domain/showcase'
import { ITEMS, SHIP_SLOTS, owns } from '../domain/items'
import { BOSS_TEMPLATES } from '../domain/bosses'
import { CAMPAIGN_TEMPLATES } from '../domain/campaigns'
import { categoryByKey } from '../domain/library'
import type { Completion } from '../domain/types'

const S = () => useGameStore.getState()
const today = () => toLocalDate()
const comp = (xp: number, over: Partial<Completion> = {}): Completion => ({ id: Math.random().toString(36), questId: 'q', questTitle: 'Q', skillIds: [], xp, baseXp: 50, completedAt: '2026-02-01T10:00:00.000Z', date: '2026-02-01', ...over })
const giveXp = (xp: number) => useGameStore.setState({ completions: [...S().completions, comp(xp)] })
const giveCoins = (n: number) => useGameStore.setState({ claims: { ...S().claims, [`gift${Math.random()}`]: n } })
beforeEach(() => { useGameStore.setState({ ...emptyState(), mode: 'real' }); S().createProfile('Alex', 'Star', '#7C5CFF') })

/** a V3 save at a given amount of XP */
const v3 = (xp: number) => {
  const { ship: _s, discovered: _d, ...rest } = JSON.parse(JSON.stringify(emptyState()))
  return { ...rest, schemaVersion: 3, profile: { id: 'p', name: 'Alex', avatarIcon: 'Star', avatarColor: '#fff', createdAt: '2026-01-01T00:00:00.000Z', settings: {} }, completions: [comp(xp)], notes: ['welcome-v3'], mapAt: 'woods', purchases: [{ item: 'head:stargazer', coins: 10, at: today() }], unlocked: ['head:stargazer'], cosmetics: { ...rest.cosmetics, head: 'stargazer', theme: 'tide' } }
}

describe('v3 -> v4 migration', () => {
  it('keeps every V3 field and adds a ship', () => {
    const old = v3(xpToReach(16)); const s = migrate(structuredClone(old))
    expect(s.schemaVersion).toBe(SCHEMA_VERSION); expect(SCHEMA_VERSION).toBe(4)
    for (const k of ['completions', 'purchases', 'mapAt', 'campaigns', 'trees', 'restDays', 'goals'] as const) expect(s[k]).toEqual((old as never)[k])
    expect(s.cosmetics).toMatchObject({ head: 'stargazer', theme: 'tide', paint: 'comet' })
    expect(s.unlocked).toContain('head:stargazer')
    expect(s.notes).toEqual(['welcome-v4'])
  })
  it('every region that was open stays open, and the engine that reached it is free', () => {
    const before = coinBalance({ ...emptyState(), ...v3(xpToReach(16)) } as never)
    const s = migrate(v3(xpToReach(16)))
    expect(s.discovered).toEqual(expect.arrayContaining(['camp', 'woods', 'scholars', 'ridge', 'harbour', 'city']))
    expect(s.discovered).not.toContain('still')
    expect(s.ship.engine).toBe(4)
    expect(coinBalance(s)).toBe(before)
  })
  it('a brand new V3 player starts at the moon', () => expect(migrate(v3(0)).discovered).toEqual(['camp']))
  it('migrating twice changes nothing more', () => { const a = migrate(v3(5000)); expect(migrate(structuredClone(a))).toEqual(a) })
  it('survives damaged ship data in a backup', () => {
    const s = migrate({ ...migrate(v3(5000)), ship: 'nope', discovered: null })
    expect(s.ship.engine).toBeGreaterThanOrEqual(1); expect(s.discovered).toContain('camp')
  })
})

describe('ship systems', () => {
  it('classes only ever grow with level', () => {
    expect(shipClass(1).cls).toBe(1); expect(shipClass(15).name).toBe('Ranger'); expect(shipClass(99).cls).toBe(SHIP_CLASSES.length)
  })
  it('an upgrade costs coins, never XP, and cannot be bought without them', () => {
    expect(S().upgradeShip('engine')).toBeNull()
    giveCoins(100); const xp = totalXp(S()), coins = coinBalance(S())
    expect(S().upgradeShip('engine')).toBe(2)
    expect(totalXp(S())).toBe(xp); expect(coinBalance(S())).toBe(coins - 40)
  })
  it('stops at the last mark', () => {
    giveCoins(9999)
    for (const d of SYSTEMS) { for (let i = 1; i < d.cost.length; i++) expect(S().upgradeShip(d.key)).toBe(i + 1); expect(upgradeCost(S(), d.key)).toBeNull(); expect(S().upgradeShip(d.key)).toBeNull() }
  })
  it('every mark has a cost and a better effect', () => { for (const d of SYSTEMS) { expect(d.value.length).toBe(d.cost.length); d.value.reduce((a, b) => { expect(b).toBeGreaterThan(a); return b }) } })
  it('wings raise mission coins', () => { const a = missionCoins(S()); giveCoins(999); S().upgradeShip('wings'); S().upgradeShip('wings'); expect(missionCoins(S())).toBe(a + 2) })
  it('a better shield covers a longer rest', () => {
    const done = [comp(50, { date: addDays(today(), -11) })]
    expect(autoRestDays(done, today(), [], 7)).toEqual([])
    expect(autoRestDays(done, today(), [], 12).length).toBe(10)
  })
  it('renaming and painting stick, and a blank name is ignored', () => {
    S().renameShip('  Comet  '); S().renameShip('   '); expect(S().ship.name).toBe('Comet')
    S().setShipColors({ hull: '#111111', trim: '#222222', glow: '#333333' }); expect(S().cosmetics.paint).toBe('custom')
  })
})

describe('galaxy', () => {
  it('is well formed: every link in it points at something real', () => {
    const keys = new Set(REGIONS.map((r) => r.key)); expect(keys.size).toBe(12)
    for (const [a, b] of ROUTES) { expect(keys.has(a)).toBe(true); expect(keys.has(b)).toBe(true) }
    for (const r of REGIONS) {
      expect(r.signals).toHaveLength(4)
      for (const c of [...r.cats, ...r.signals.map((g) => g.cat)]) expect(categoryByKey[c]).toBeTruthy()
      if (r.boss) expect(BOSS_TEMPLATES.some((b) => b.key === r.boss)).toBe(true)
      if (r.campaign) expect(CAMPAIGN_TEMPLATES.some((c) => c.key === r.campaign)).toBe(true)
    }
    for (const b of BOSS_TEMPLATES.filter((x) => !x.plus)) expect(REGIONS.some((r) => r.boss === b.key), b.key).toBe(true)
  })
  it('a jump needs both the level and the engine', () => {
    expect(S().travel('woods')).toBeNull()
    giveXp(xpToReach(2)); expect(S().travel('woods')).toBeNull()
    giveCoins(100); S().upgradeShip('engine')
    expect(S().travel('woods')).toMatchObject({ from: 'camp', first: true })
    expect(S().discovered).toEqual(['camp', 'woods']); expect(S().mapAt).toBe('woods')
    expect(S().travel('camp')).toMatchObject({ first: false }); expect(S().travel('nowhere')).toBeNull()
  })
  it('hides mysteries until somebody goes there', () => {
    const v = () => regionViews(S()).find((x) => x.region.key === 'veil')!
    expect(v().hidden).toBe(true)
    useGameStore.setState({ discovered: ['camp', 'veil'] }); expect(v().hidden).toBe(false)
  })
  it('special missions pay once, only where you have landed, and can be undone', () => {
    const k = signalKey('camp', 0)
    expect(S().completeSignal(signalKey('woods', 0))).toBeNull()
    const res = S().completeSignal(k)!; expect(res.completion.xp).toBeGreaterThan(0)
    expect(S().completeSignal(k)).toBeNull()
    S().undoCompletion(res.completion.id); expect(S().completeSignal(k)).toBeTruthy()
  })
  it('a better cockpit reads more signals', () => {
    const open = () => regionViews(S())[0].signals.filter((x) => x.state === 'open').length
    expect(open()).toBe(1); giveCoins(500); S().upgradeShip('cockpit'); expect(open()).toBe(2); expect(systemValue(S(), 'cockpit')).toBe(2)
  })
})

describe('current objective', () => {
  it('walks a new player from reach, to upgrade, to jump', () => {
    let o = currentObjective(S()); expect(o.kind).toBe('reach'); expect(o.target!.region.key).toBe('woods'); expect(o.missionsAway).toBeGreaterThan(0)
    giveXp(xpToReach(2)); useGameStore.setState({ completions: S().completions.map((c) => ({ ...c, baseXp: 10 })) }); giveCoins(60)
    expect(currentObjective(S()).kind).toBe('upgrade')
    S().upgradeShip('engine'); o = currentObjective(S()); expect(o.kind).toBe('jump')
    S().travel('woods'); expect(currentObjective(S()).target!.region.key).not.toBe('woods')
  })
  it('always has something to say, at any level', () => {
    for (const l of [1, 3, 6, 9, 15, 25, 40, 80]) { useGameStore.setState({ completions: [comp(xpToReach(l))] }); const o = currentObjective(S()); expect(o.title).toBeTruthy(); expect(o.pct).toBeGreaterThanOrEqual(0); expect(o.pct).toBeLessThanOrEqual(1); for (const u of nextUnlocks(S())) expect(u.pct).toBeLessThanOrEqual(1) }
  })
  it('ends well when everything is charted', () => { useGameStore.setState({ discovered: REGIONS.map((r) => r.key) }); expect(['chart', 'done']).toContain(currentObjective(S()).kind) })
})

describe('Nova', () => {
  it('has something for every situation and never points at a missing screen', () => {
    for (const st of [S(), buildShowcaseState()]) {
      const t = topics(st, today()); expect(t.length).toBeGreaterThanOrEqual(5); expect(new Set(t.map((x) => x.key)).size).toBe(t.length)
      for (const x of t) { expect(x.beats.length).toBeGreaterThan(0); if (x.action && !x.action.do) expect(x.action.to).toMatch(/^\/(map|hangar|discover|bosses)/) }
    }
  })
  it('has a story for every world', () => { for (const r of REGIONS) expect(topics({ ...S(), mapAt: r.key }, today()).find((t) => t.key === 'story')!.beats.length).toBeGreaterThanOrEqual(2) })
})

describe('ship cosmetics', () => {
  it('covers every slot with a free starter', () => { for (const k of SHIP_SLOTS) { const l = ITEMS.filter((i) => i.slot === k); expect(l.length, k).toBeGreaterThanOrEqual(4); expect(l.some((i) => owns(S(), i.id)), k).toBe(true) } })
})

describe('showcase voyage', () => {
  it('has everything the tour needs, in order', () => {
    useGameStore.setState({ ...buildShowcaseState(), mode: 'showcase' })
    expect(S().travel('city')).toBeNull()
    expect(coinBalance(S())).toBeGreaterThanOrEqual(260)
    expect(S().upgradeShip('engine')).toBe(4)
    expect(S().travel('city')).toMatchObject({ first: true })
    const c = regionViews(S()).find((v) => v.region.key === 'cradle')!
    expect(c.reqs.filter((q) => !q.done)).toEqual([])
    expect(S().travel('cradle')).toMatchObject({ first: true })
  })
  it('never touches the real profile', () => {
    S().renameShip('Mine'); const real = { ...S() }
    S().enterShowcase(); S().renameShip('Theirs'); S().upgradeShip('engine'); S().travel('city'); S().exitShowcase()
    expect(S().ship).toEqual(real.ship); expect(S().discovered).toEqual(real.discovered); expect(S().completions).toEqual(real.completions)
  })
})
