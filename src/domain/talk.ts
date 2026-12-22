import type { GameState } from './types'
import { currentObjective } from './objective'
import { regionByKey, regionViews } from './map'
import { MARK, SYSTEMS, upgradeCost } from './ship'
import { coinBalance } from './coins'
import { currentStreak } from './streaks'
import { recommend } from './recommend'
import { bossProgress } from './bosses'
import type { NovaMood } from '../store/useUiStore'

/**
 * Nova's conversations. Every line is written here by hand and chosen from the player's own data on the device;
 * nothing is generated or sent anywhere.
 */
export interface TalkAction { label: string; to?: string; do?: 'rest' | 'launch' }
export interface TalkBeat { text: string; mood: NovaMood }
export interface Topic { key: string; ask: string; beats: TalkBeat[]; action?: TalkAction }

/** One memory per world, told once the player has been there. */
const STORIES: Record<string, string[]> = {
  camp: ['I woke up here, you know. One lantern was still lit.', 'I waited by it. I was not sure what for. Then you turned up and wrote a mission down.'],
  woods: ['The trees in Whisperwood only talk to people who sit still.', 'I lasted eleven seconds. You would do better.'],
  scholars: ['There is a library on Scholar’s Reach with one empty shelf.', 'It is for the book you have not finished yet. No pressure. It is a very patient shelf.'],
  bloom: ['Rose Nebula makes nothing. No metal, no fuel, no maps.', 'Everyone who visits says it is the place they needed most.'],
  ridge: ['I raced a rock once in the Iron Belt. I lost.', 'The rock was not even trying. I have thought about that a lot.'],
  relay: ['Relay Nine still sends the same message every morning: ready when you are.', 'Nobody has answered in years. I like that it keeps asking.'],
  harbour: ['The first time I spoke to a stranger was in Voice Harbour.', 'I said “hello” and then hid behind a crate. Second time, no crate.'],
  veil: ['I did not know the Veil was there. I only knew the stars went quiet in one spot.', 'Sometimes a gap is the most interesting thing on the map.'],
  city: ['Every clock in Clockwork City is slightly wrong.', 'They fix one a day. They have never once talked about being finished.'],
  still: ['Stillwater taught me to do nothing properly.', 'It is harder than flying. You have to leave the engine off.'],
  cradle: ['So. This is where I am from.', 'All that way, and the thing at the end of it looked a bit like me. I am glad you were there.'],
  summit: ['From the Dawn Star you can see every world you landed on.', 'They look small. You made them, though, one ordinary day at a time.'],
}
const CHEER: [string, string][] = [
  ['Think of the smallest version of the thing. Smaller. There, that one.', 'Do only that. If you stop after it, today still counted.'],
  ['You do not have to feel ready. Engines are cold every single time they start.', 'Two minutes. I will keep the lights on.'],
  ['You have done hard things on worse days than this. I have the log, I checked.', 'One mission. Then we look out of the window.'],
]

export function topics(s: GameState, today: string): Topic[] {
  const o = currentObjective(s), coins = coinBalance(s), streak = currentStreak(s.completions, today, s.restDays)
  const doneToday = s.completions.filter((c) => c.date === today).length
  const out: Topic[] = []

  const rec = recommend(s, today, { limit: 1 })[0]?.template
  const plan: Topic = { key: 'next', ask: 'What should we do next?', beats: [] }
  if (o.kind === 'jump') Object.assign(plan, { beats: [{ text: o.target!.hidden ? 'Something is calling us and we can finally reach it.' : `${o.target!.region.name} is in range.`, mood: 'surprised' }, { text: 'I have the course ready. I may have had it ready since breakfast.', mood: 'happy' }], action: { label: 'Open the galaxy', to: `/map?go=${o.target!.region.key}` } })
  else if (o.kind === 'upgrade') Object.assign(plan, { beats: [{ text: `We have the coins for ${o.title.replace('Fit ', '')}.`, mood: 'proud' }, { text: `${o.why} Shall we get our hands dirty?`, mood: 'wink' }], action: { label: 'Go to the hangar', to: '/hangar?s=engine' } })
  else if (o.kind === 'reach') Object.assign(plan, { beats: [{ text: `${o.title}. By my sums that is about ${o.missionsAway} ${o.missionsAway === 1 ? 'mission' : 'missions'} away.`, mood: 'focused' }, { text: rec ? `If you want somewhere to begin: “${rec.title}”. ${rec.minutes} minutes or so.` : 'Any mission you finish moves us closer.', mood: 'happy' }], action: { label: 'Show me missions', to: '/discover' } })
  else if (o.kind === 'chart') Object.assign(plan, { beats: [{ text: `${o.target!.region.name} is nearly on our chart.`, mood: 'focused' }, { text: 'Let us go and finish what we started there.', mood: 'happy' }], action: { label: 'Go there', to: `/map/${o.target!.region.key}` } })
  else Object.assign(plan, { beats: [{ text: 'There is nowhere left on the map we have not been.', mood: 'love' }, { text: 'So now we get to do things only because we like them.', mood: 'happy' }] })
  out.push(plan)

  const fight = Object.values(s.bosses).map((b) => ({ b, p: bossProgress(b, s) })).filter((x) => !x.p.defeated).sort((a, b) => a.p.remaining - b.p.remaining)[0]
  if (fight) out.push({ key: 'boss', ask: `How do we beat ${fight.b.name}?`, beats: [{ text: `${fight.p.remaining} more ${fight.p.remaining === 1 ? 'hit' : 'hits'}. ${fight.p.label}.`, mood: 'focused' }, { text: 'It only feels real effort. That is bad news for it, because you have plenty.', mood: 'wink' }], action: { label: 'To the battle', to: `/bosses/${fight.b.id}` } })

  const afford = SYSTEMS.filter((x) => { const c = upgradeCost(s, x.key); return c !== null && c <= coins })
  out.push({ key: 'ship', ask: 'How is the ship?', beats: [
    { text: `${s.ship.name}: engine Mark ${MARK[s.ship.engine]}, shield Mark ${MARK[s.ship.shield]}, wings Mark ${MARK[s.ship.wings]}, cockpit Mark ${MARK[s.ship.cockpit]}. I talk to it when you are out.`, mood: 'proud' },
    { text: afford.length ? `We can afford a better ${afford.map((a) => a.name.toLowerCase()).join(' or ')} right now.` : 'Purring nicely. A few more missions and we can bolt something new on.', mood: afford.length ? 'love' : 'happy' },
  ], action: { label: 'Go to the hangar', to: afford[0] ? `/hangar?s=${afford[0].key}` : '/hangar' } })

  const c = CHEER[s.completions.length % CHEER.length]
  out.push({ key: 'cheer', ask: 'I can’t get started', beats: [{ text: c[0], mood: 'love' }, { text: c[1], mood: 'happy' }], action: { label: 'Find something short', to: '/discover?t=15' } })

  const resting = s.restDays.includes(today)
  if (resting) out.push({ key: 'rest', ask: 'I’m resting today', beats: [{ text: 'Good. Engines off, feet up. That is an order, from me, a very small robot.', mood: 'sleepy' }, { text: `Your ${streak}-day streak is safe. It will be here tomorrow, and so will I.`, mood: 'love' }] })
  else out.push({ key: 'rest', ask: 'I’m tired today', beats: [
    { text: doneToday ? `You already finished ${doneToday} today. Tired makes sense.` : 'Then today can be a rest day. Nothing is lost by it.', mood: 'love' },
    { text: `The shield covers up to ${SYSTEMS[1].value[s.ship.shield - 1]} days away, so your streak will wait for you.`, mood: 'sleepy' },
  ], ...(doneToday ? {} : { action: { label: 'Rest today', do: 'rest' } as TalkAction }) })

  const here = regionByKey.get(s.mapAt) ?? regionByKey.get('camp')!
  out.push({ key: 'story', ask: `Tell me about ${here.name}`, beats: [{ text: here.line, mood: 'focused' }, ...STORIES[here.key].map((text, i) => ({ text, mood: (i ? 'love' : 'idle') as NovaMood }))], action: { label: 'Look around', to: `/map/${here.key}` } })

  const mystery = regionViews(s).find((v) => v.hidden)
  if (mystery) out.push({ key: 'signal', ask: 'What is that unknown signal?', beats: [{ text: 'Honestly? I do not know. It is not on any chart I was built with.', mood: 'surprised' }, { text: mystery.reqs.every((q) => q.done) ? 'We could find out right now.' : `We would need: ${mystery.reqs.filter((q) => !q.done).map((q) => q.label.charAt(0).toLowerCase() + q.label.slice(1)).join(', ')}.`, mood: 'focused' }], action: { label: 'See it on the map', to: `/map?go=${mystery.region.key}` } })
  return out
}
