// End-to-end journeys on Galaxy-sized viewports, run side by side in separate profiles.
// Usage: npm run build && npm run e2e            (one journey: node scripts/e2e.mjs odyssey)
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const OUT = process.env.SHOTS ?? '/tmp/levelup-shots'
mkdirSync(OUT, { recursive: true })
const PORT = 4173
const URL = process.env.E2E_URL ?? `http://localhost:${PORT}/`
const server = process.env.E2E_URL ? null : spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
if (server) for (let i = 0; i < 50; i++) { try { await fetch(URL); break } catch { await sleep(200) } }
const browser = await chromium.launch()

/** A phone with its own storage plus the helpers every journey needs. */
async function phone(name, log, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, ...opts })
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const btn = (n, exact) => page.getByRole('button', { name: n, exact })
  return {
    ctx, page, errors, btn,
    shot: async (n) => { await sleep(400); await page.screenshot({ path: `${OUT}/${name}-${n}.png` }) },
    tab: (n) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp('^' + n) }).click(),
    go: async (hash) => { await page.evaluate((h) => { location.hash = h }, hash); await sleep(250) },
    /** closes queued celebrations until the screen is quiet */
    quiet: async () => {
      for (let i = 0, calm = 0; i < 30 && calm < 4; i++) {
        const skip = btn('Skip', true).first()
        if (await skip.isVisible().catch(() => false)) { calm = 0; await skip.click({ timeout: 900 }).catch(() => {}) } else calm++
        await sleep(300)
      }
    },
    seen: (loc, ms = 5000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false),
    saved: () => page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('levelup.state')); return JSON.parse(localStorage.getItem(k) ?? 'null') }),
    onboard: async (player, { skills = [/Quran Memorisation/, /Football/] } = {}) => {
      await btn('Start Your Journey').click(); await btn('Begin').click()
      await page.getByLabel('Player name').fill(player)
      await btn('Continue').click(); await btn('Continue').click()
      for (const s of skills) await btn(s).click()
      await btn('Continue').click(); await btn('Start my journey').click()
      await page.getByText(player).first().waitFor()
    },
    clip: () => page.evaluate(() => navigator.clipboard.readText()),
    log,
  }
}
const overflow = () => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('main')].some((m) => m.scrollWidth > m.clientWidth + 1)

const journeys = {
  /* first run, quests, XP, undo, editing, skills, history, persistence, offline */
  async core(ok, log) {
    const t = await phone('core', log), { page, btn } = t
    await page.goto(URL)
    await btn('Start Your Journey').waitFor()
    ok(await btn(/Install app/).isVisible() && await page.getByRole('img', { name: /Nova/ }).first().isVisible(), 'landing shows Nova, start and install')
    await btn('Start Your Journey').click(); await btn('Begin').click()
    await page.getByLabel('Player name').fill('Alex')
    await btn('Continue').click(); await btn('Continue').click()
    await btn(/Quran Memorisation/).click(); await btn(/Football/).click()
    await btn(/Custom skill/).click(); await page.getByLabel('Custom skill name').fill('Guitar'); await btn('Add skill').click()
    await btn('Continue').click()
    ok((await page.getByLabel('Quest', { exact: true }).inputValue()).length > 3, 'first quest is prefilled')
    await btn('Start my journey').click()
    ok(await t.seen(page.getByText('Alex')) && await btn('Talk to Nova').isVisible() && await page.getByText('Novice').first().isVisible(), 'dashboard shows player, rank and Nova')
    await t.shot('home')

    await page.locator('section[aria-label="Missions"]').getByRole('button', { name: /^Complete / }).first().click()
    ok(await t.seen(btn('Undo', true)), 'completing a mission offers Undo')
    await t.quiet(); await sleep(500)
    await page.reload(); await page.getByText('Alex').first().waitFor()
    ok(await t.seen(btn(/^Undo completion of/)), 'completion persisted after reload')
    await btn(/^Undo completion of/).first().click(); await sleep(300)
    ok((await t.saved()).completions.length === 0 || (await sleep(500), (await t.saved()).completions.length === 0), 'undo removes the completion and its XP')

    await btn('New quest').click(); await page.getByRole('dialog', { name: 'New quest' }).waitFor()
    await page.goBack(); await page.getByRole('dialog', { name: 'New quest' }).waitFor({ state: 'detached' })
    ok(/\/(#\/)?$/.test(page.url()), 'Android back closes the sheet and stays on the screen')
    await btn('New quest').click(); await btn('Create quest').click()
    ok(await t.seen(page.getByText('What do you need to do?')), 'empty quest title shows a validation error')
    await page.getByLabel('Quest', { exact: true }).fill('Beat the final boss')
    await page.getByRole('radio', { name: /Epic/ }).click()
    await page.getByLabel(/Custom XP/).fill('400')
    await page.getByRole('radio', { name: /One-off/ }).click()
    await btn('Create quest').click()
    await t.tab('Quests'); await btn('Complete Beat the final boss').click()
    const lvl = page.getByRole('dialog', { name: /^Level up/ })
    await lvl.waitFor()
    ok(await t.seen(lvl.getByRole('button', { name: /^(Continue|Next)$/ }), 6500) && /Level [34]/.test(await lvl.innerText()), 'level-up cinematic plays through to Continue')
    await btn('Skip', true).first().click()
    ok(await lvl.waitFor({ state: 'detached', timeout: 1500 }).then(() => true, () => false), 'celebration closes at once')
    await t.quiet()

    await page.getByRole('tab', { name: 'Done' }).click()
    await btn('Edit quest Beat the final boss').click()
    await page.getByLabel('Quest', { exact: true }).fill('Beat the boss (edited)'); await btn('Save changes').click()
    ok(await t.seen(page.getByText('Beat the boss (edited)')), 'quest edit saved')
    await btn('Edit quest Beat the boss (edited)').click(); await btn('Delete quest').click(); await btn('Delete quest').last().click(); await sleep(500)
    ok(await page.getByText('Beat the boss (edited)').count() === 0, 'quest deleted')

    await t.tab('Skills'); await page.getByRole('link', { name: /Quran Memorisation/ }).click()
    await btn(/^Edit Quran/).click(); await page.getByLabel('Name', { exact: true }).fill('Quran Hifz'); await btn('Save changes').click()
    ok(await t.seen(page.getByRole('heading', { name: 'Quran Hifz' })), 'skill rename saved')

    await t.tab('Activity'); ok(await t.seen(page.getByText('XP by week')), 'statistics render from real activity')
    await btn('Show as table').click(); ok(await page.getByRole('columnheader', { name: 'Week of' }).isVisible(), 'weekly chart has a table view')
    await page.getByRole('radio', { name: 'History' }).click()
    ok(await t.seen(page.getByText('Beat the final boss')), 'history keeps the deleted quest’s record')
    await t.shot('history')
    ok(await page.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 40; i++) { const n = (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))).reduce((a, b) => a + b, 0); if (n > 60) return true; await new Promise((r) => setTimeout(r, 250)) } return false }), 'app is fully cached for offline use')
    await t.ctx.setOffline(true); await page.reload()
    await t.tab('Profile'); ok(await t.seen(page.getByText('Total XP')), 'opens offline')
    await t.go('/map'); ok(await t.seen(page.getByText('Adventure map')), 'on-demand screens open offline')
    await t.ctx.setOffline(false)
    return t
  },

  /* V3: library, campaigns, trees, bosses, map, wardrobe, shop, missions */
  async odyssey(ok, log) {
    const t = await phone('odyssey', log), { page, btn } = t
    await page.goto(URL); await t.onboard('Alex', { skills: [/Quran Memorisation/, /Football/, /Academic Revision/] })
    // quest discovery
    await t.go('/discover'); ok(await t.seen(page.getByText('Browse 176 quests')) && await btn(/^Add /).count() >= 5, 'library suggests quests straight away')
    await btn('Quran', true).click(); await page.getByText('Quran & Islamic learning').first().waitFor(); await sleep(300); ok(await btn(/^Add /).count() >= 10, 'choosing a category lists its quests')
    await btn('Everything', true).click()
    await page.getByLabel('Search quests').fill('keepy'); await sleep(300)
    ok(await t.seen(btn(/^Customise .*keepy/i)), 'search finds a template')
    await btn(/^Customise .*keepy/i).first().click()
    await page.getByLabel('Quest', { exact: true }).fill('60 keepy-uppies'); await btn('Add quest').click(); await sleep(300)
    ok(Object.values((await t.saved()).quests).some((q) => q.title === '60 keepy-uppies'), 'template can be customised before adding')
    await page.getByLabel('Search quests').fill('zzzz'); ok(await t.seen(btn(/zzzz/)), 'no match offers to create your own')
    // campaign
    await t.go('/campaigns'); await btn(/Master Five Football Tricks/).click(); await btn('Begin').click()
    await page.getByRole('region', { name: 'Current step' }).waitFor()
    const step1 = await page.getByRole('region', { name: 'Current step' }).getByRole('heading').innerText()
    for (let i = 0; i < 12; i++) { await btn(/^(Log a session|Mark as done)/).click(); await sleep(250); await t.quiet(); if (await page.getByRole('region', { name: 'Current step' }).getByRole('heading').innerText() !== step1) break }
    ok(await page.getByRole('region', { name: 'Current step' }).getByRole('heading').innerText() !== step1, 'finishing a campaign step opens the next')
    await t.shot('campaign')
    await t.go('/campaigns'); await btn('Campaign', true).click(); await page.getByRole('textbox', { name: 'Goal' }).fill('My stall'); await page.getByLabel('Step 1', { exact: true }).fill('Book a table'); await btn('Create campaign').click()
    ok(await t.seen(page.getByText('Book a table')), 'custom campaign created')
    // skill tree
    await t.tab('Skills'); await page.getByRole('link', { name: /Academic Revision/ }).click()
    const tree = page.getByRole('region', { name: 'Skill tree' })
    await btn('Edit tree').click(); await tree.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByRole('textbox', { name: 'Milestone' }).fill('Own node'); await page.getByRole('radio', { name: 'I decide' }).click(); await page.getByRole('dialog').getByRole('button').last().click(); await sleep(400)
    await btn('Finish editing').click()
    ok(await tree.getByRole('button', { name: /^Own node/ }).isVisible(), 'custom tree node added')
    const root = tree.getByRole('button', { name: /ready to unlock/ })
    if (!(await root.count())) { await page.getByRole('region', { name: 'Quests' }).getByRole('button', { name: /^Complete / }).first().click().catch(() => {}); await t.quiet() }
    log(`ready nodes: ${await root.count()}`)
    // boss
    await t.go('/bosses'); await btn('Boss', true).click()
    await page.getByRole('textbox', { name: 'Boss name' }).fill('Tiny Boss'); await page.getByRole('textbox', { name: 'How many' }).fill('2'); await btn(/^Forge boss/).click()
    ok(await t.seen(page.getByRole('dialog').getByText(/Tiny Boss/i)), 'boss introduction plays')
    await t.quiet(); await page.getByText('HP 100%').waitFor()
    const atk = page.getByRole('region', { name: 'Your attacks' })
    await atk.getByRole('button', { name: /^Complete / }).first().click(); await t.quiet()
    ok(await t.seen(page.getByText('HP 50%')), 'a real quest takes health off the boss')
    await atk.getByRole('button', { name: /^Complete / }).first().click()
    ok(await t.seen(page.getByRole('dialog', { name: /Victory/ })), 'final blow plays the victory')
    await t.quiet(); ok(await t.seen(page.getByText('Defeated')), 'boss stays defeated'); await t.shot('boss')
    await t.go('/bosses'); await page.getByRole('region', { name: 'Bestiary' }).getByRole('button', { name: /Midnight Moth/ }).click()
    await page.getByRole('radio', { name: /Hard/ }).click(); await btn('Fight').click(); await t.quiet()
    ok(await t.seen(page.getByRole('heading', { name: 'Midnight Moth' })), 'bestiary boss summoned on hard')
    // map
    await t.go('/map'); await btn(/^Lantern Camp/).click(); ok(await t.seen(page.getByRole('region', { name: 'Lantern Camp' })), 'map region opens its journal'); await t.shot('map')
    // coins, shop, wardrobe
    const before = await t.saved()
    await t.go('/shop'); await t.quiet(); const balance = Number((await page.locator('header').innerText()).replace(/\D/g, ''))
    ok(balance > 0, `coins earned from quests (${balance})`)
    await btn(/^Tiny Bow Tie/).click()
    if (balance >= 40) { await btn('Buy for 40 coins').click(); await sleep(500); await t.quiet(); const a = await t.saved(); ok(a.completions.length === before.completions.length && JSON.stringify(a.purchases ?? a.unlocked).includes('bow'), 'buying spends coins and leaves XP alone') }
    else { ok(await btn(/more coins needed/).isVisible(), 'an item you cannot afford says what is missing'); await page.keyboard.press('Escape'); await sleep(350) }
    await t.go('/nova'); await t.quiet(); await page.getByRole('tab', { name: 'Colours' }).click()
    ok(await t.seen(page.getByText('Mix your own colours.')), 'wardrobe has a colour mixer')
    await page.getByRole('tab', { name: 'Head' }).click(); await page.getByRole('tabpanel').or(page.locator('main')).getByRole('button', { name: /Cadet Helmet|Little Sprout/ }).first().click(); await sleep(300); await t.shot('wardrobe')
    await t.go('/studio'); ok(await t.seen(page.getByRole('tab', { name: 'Nameplate' })), 'studio opens')
    // missions and rest
    await t.tab('Home'); await btn('Mission settings').click(); await page.getByRole('radio', { name: /Light|Gentle|Easy/ }).first().click(); await btn('Done').click(); await sleep(300)
    const swap = btn(/^Swap /).first(); if (await swap.count()) { const n = await swap.getAttribute('aria-label'); await swap.click(); await sleep(400); ok((await btn(/^Swap /).first().getAttribute('aria-label').catch(() => '')) !== n, 'a mission can be swapped') }
    return t
  },

  /* challenges between two phones, reduced motion, Plus preview, profile, showcase isolation */
  async social(ok, log) {
    const t = await phone('social', log), { page, btn } = t
    await page.goto(URL); await t.onboard('Alex')
    await t.go('/challenges'); ok(await t.seen(page.getByText(/Peer-to-peer and self-reported/)), 'challenges are labelled self-reported')
    await btn(/Train together/).click(); await page.getByLabel('Title').fill('Test run'); await btn('Create challenge').click()
    const card = page.getByRole('article', { name: 'Challenge Test run' }); await card.waitFor()
    ok(await card.getByText('/ 30 together').isVisible(), 'team challenge from a template')
    await btn('Invite').click(); await sleep(300); const link = await t.clip(); ok(/#\/c\/LU1\./.test(link), 'invite link copied')
    // friend's phone, reduced motion on
    const f = await phone('friend', log, { reducedMotion: 'reduce' })
    await f.page.goto(URL + '#/c/' + link.split('#/c/')[1]); await f.onboard('Calm').catch(() => {})
    ok(await f.seen(f.btn('Accept challenge')), 'shared link survives landing and onboarding')
    ok(await f.page.getByText('wants you on the team').isVisible(), 'invite shows team mode')
    await f.btn('Accept challenge').click(); await f.page.getByRole('article', { name: 'Challenge Test run' }).waitFor()
    await f.go('/'); await f.btn('New quest').click(); await f.page.getByLabel('Quest', { exact: true }).fill('Big one'); await f.page.getByLabel(/Custom XP/).fill('300'); await f.page.getByRole('radio', { name: /One-off/ }).click(); await f.btn('Create quest').click()
    await f.tab('Quests'); await f.btn('Complete Big one').click(); const lv = f.page.getByRole('dialog', { name: /^Level up/ }); await lv.waitFor(); await sleep(250)
    ok(await lv.getByRole('button', { name: /^(Continue|Next)$/ }).isVisible() && await lv.evaluate((e) => [...e.querySelectorAll('h1,h2,p')].every((n) => getComputedStyle(n).opacity !== '0')), 'reduced motion shows the whole celebration at once')
    await f.quiet(); await f.go('/challenges'); await f.btn('Share result').click(); await sleep(300); const res = await f.clip(); ok(/#\/r\/LU1R\./.test(res), 'result link copied')
    await f.ctx.close()
    await page.goto(URL + '#/r/' + res.split('#/r/')[1]); await btn('Add to my challenge').click(); await card.waitFor()
    ok(await card.getByText('self-reported').first().isVisible() && await card.getByText('Calm').isVisible(), 'friend result added and labelled self-reported'); await t.shot('team')
    await btn('Card', true).click(); ok(await t.seen(page.getByRole('img', { name: 'Challenge card: Test run' })), 'challenge card renders'); await page.keyboard.press('Escape'); await sleep(400)
    // profile and Plus
    await t.tab('Profile'); ok(await t.seen(page.getByText('Favourite skill')) && await page.getByText('Longest streak').isVisible(), 'profile shows favourite skill and longest streak')
    await btn('Share stats').click(); await page.getByRole('img', { name: /Stats card for Alex/ }).waitFor()
    const [dl] = await Promise.all([page.waitForEvent('download'), btn('Download image').click()]); const png = readFileSync(await dl.path())
    ok(png.subarray(1, 4).toString() === 'PNG' && png.length > 20000, `share card downloads as an image (${Math.round(png.length / 1024)} kB)`); await page.keyboard.press('Escape'); await sleep(400)
    await page.getByRole('link', { name: /Plus preview/ }).click(); ok(await t.seen(page.getByText('Nothing is for sale')) && await page.getByText('Product preview').isVisible(), 'Plus is a labelled preview with no payment')
    await page.getByRole('switch', { name: 'Premium demo mode' }).click(); ok(await t.seen(btn('Try the looks')), 'premium demo mode works'); await page.getByRole('switch', { name: 'Premium demo mode' }).click()
    // showcase isolation
    await sleep(500); const real = JSON.stringify(await t.saved())
    await t.tab('Profile'); await btn(/Showcase Mode/).click(); await page.getByText('Sample data, not your progress').waitFor()
    ok(await t.seen(page.getByRole('dialog', { name: 'Showcase step 1 of 7' })), 'showcase starts its guided tour')
    await btn('Demo tools').click(); await btn(/Defeat the Revision Titan/).click(); ok(await t.seen(page.getByRole('dialog', { name: /Victory/ })), 'demo tools play the boss victory'); await t.quiet()
    await btn(/Exit/).click(); await sleep(700)
    ok(JSON.stringify(await t.saved()) === real, 'showcase left the real save byte for byte the same')
    await page.reload(); ok(await t.seen(page.getByText('Alex')) && await page.getByText('Showcase Mode', { exact: true }).count() === 0, 'back to the real profile')
    return t
  },

  /* a V1 save opens in V3, and no screen overflows on any Galaxy width */
  async upgrade(ok, log) {
    const seed = readFileSync(new globalThis.URL('./seed-shots.mjs', import.meta.url), 'utf8').match(/addInitScript\((\(\) => \{[\s\S]*?\n\})\)/)[1]
    const t = await phone('upgrade', log), { page } = t
    await t.ctx.addInitScript(`(${seed})()`)
    await page.goto(URL); await page.getByText('Alex').first().waitFor()
    ok(await t.seen(page.getByText('Welcome to Odyssey')), 'old save opens with a welcome note'); await t.shot('home')
    await page.getByRole('button', { name: 'Dismiss' }).or(page.getByRole('button', { name: /^Close|^Hide/ })).first().click(); await sleep(600)
    const s = await t.saved()
    ok(s.schemaVersion === 3 && s.completions.length === 25 && Object.keys(s.skills).length === 5 && Object.keys(s.quests).length === 6, 'all 25 completions, 5 skills and 6 quests survived the upgrade')
    const routes = ['/', '/quests', '/discover', '/discover?c=quran', '/campaigns', '/bosses', '/challenges', '/skills', '/skills/s1', '/activity', '/profile', '/nova', '/studio', '/shop', '/inventory', '/plus', '/map']
    let bad = 0
    for (const [w, h] of [[344, 760], [360, 780], [384, 854], [412, 915]]) {
      await page.setViewportSize({ width: w, height: h })
      for (const r of routes) { await t.go(r); if (await page.evaluate(overflow)) { bad++; log(`overflow on ${r} at ${w}px`) } }
    }
    ok(!bad, `no sideways scroll on ${routes.length} screens at 344/360/384/412 px`)
    return t
  },
}

const wanted = process.argv.slice(2).filter((n) => journeys[n])
const names = wanted.length ? wanted : Object.keys(journeys)
let failures = 0
await Promise.all(names.map(async (n) => {
  const lines = []
  const ok = (c, m) => { lines.push(`${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) failures++ }
  try {
    const t = await journeys[n](ok, (m) => lines.push(`      ${m}`))
    ok(!t.errors.length, `no console errors${t.errors.length ? ': ' + t.errors.slice(0, 3).join(' | ') : ''}`)
  } catch (e) {
    ok(false, `stopped: ${String(e).split('\n').slice(0, 4).join(' ')}`)
    for (const [i, c] of browser.contexts().entries()) await c.pages()[0]?.screenshot({ path: `${OUT}/error-${n}-${i}.png` }).catch(() => {})
  }
  console.log(`\n== ${n}\n${lines.join('\n')}`)
}))
await browser.close(); server?.kill()
console.log(failures ? `\n${failures} FAILED` : '\nAll e2e checks passed')
process.exit(failures ? 1 : 0)
