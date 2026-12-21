// End-to-end smoke test on a Galaxy-sized viewport. Usage: npm run build && npm run e2e
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const OUT = process.env.SHOTS ?? '/tmp/levelup-shots'
mkdirSync(OUT, { recursive: true })
const PORT = 4173
const URL = `http://localhost:${PORT}/`
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 50; i++) { try { await fetch(URL); break } catch { await sleep(200) } }

let failures = 0
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failures++ }

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const shot = async (n) => { await sleep(500); return page.screenshot({ path: `${OUT}/${n}.png` }) }
async function dismissAll(pg) {
  for (let i = 0; i < 6; i++) {
    const skip = pg.getByRole('button', { name: 'Skip' })
    if (!(await skip.isVisible().catch(() => false))) { await sleep(500); if (!(await skip.isVisible().catch(() => false))) return }
    await skip.click().catch(() => {})
    await sleep(350)
  }
}
const text = (sel) => page.locator(sel).first().innerText()

try {
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(URL)
  await page.getByRole('button', { name: 'Start Your Journey' }).waitFor()
  ok(await page.getByRole('button', { name: /Install app/ }).isVisible() && await page.getByRole('img', { name: /Nova/ }).first().isVisible(), 'landing shows Nova, start and install')
  await shot('00-landing')
  await page.getByRole('button', { name: 'Start Your Journey' }).click()
  await page.getByRole('button', { name: 'Begin' }).waitFor()
  await shot('01-welcome')
  await page.getByRole('button', { name: 'Begin' }).click()
  await page.getByLabel('Player name').fill('Alex')
  await shot('02-name')
  await page.getByRole('button', { name: 'Continue' }).click()
  await shot('03-avatar')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: /Quran Memorisation/ }).click()
  await page.getByRole('button', { name: /Football/ }).click()
  await page.getByRole('button', { name: /Custom skill/ }).click()
  await page.getByLabel('Custom skill name').fill('Guitar')
  await page.getByRole('button', { name: 'Add skill' }).click()
  await shot('04-skills')
  await page.getByRole('button', { name: 'Continue' }).click()
  ok((await page.getByLabel('Quest', { exact: true }).inputValue()).length > 3, 'first quest is prefilled')
  await shot('05-first-quest')
  await page.getByRole('button', { name: 'Start my journey' }).click()

  await page.getByText("Today's quests", { exact: false }).first().waitFor()
  ok(await page.getByText('Alex').first().isVisible(), 'dashboard shows player name')
  ok(await page.getByRole('button', { name: 'Talk to Nova' }).isVisible(), 'Nova companion on dashboard')
  ok(await page.getByText('Novice').first().isVisible(), 'rank Novice shown')
  await shot('06-home')

  // complete first quest
  const check = page.getByRole('button', { name: /^Complete / }).first()
  await check.click()
  await page.getByText('streak', { exact: false }).first().waitFor({ timeout: 3000 }).catch(() => {})
  ok(await page.getByRole('button', { name: /Undo/ }).first().isVisible(), 'XP toast with Undo appears')
  await page.waitForTimeout(250)
  await shot('07-completed')
  ok(/5[01]|2[567]/.test(await page.locator('[role=progressbar]').first().getAttribute('aria-label') ?? ''), 'player bar label has XP')

  // persistence
  await page.waitForTimeout(400)
  await page.reload()
  await page.getByText('Alex').first().waitFor()
  ok(await page.getByRole('button', { name: /^Undo completion of/ }).first().isVisible(), 'completion persisted after reload')

  // undo via card tap
  await page.getByRole('button', { name: /^Undo completion of/ }).first().click()
  ok(await page.getByRole('button', { name: /^Complete / }).first().isVisible(), 'undo restores quest availability')

  // Android back button closes an open sheet instead of leaving the screen
  await page.getByRole('button', { name: 'New quest' }).click()
  await page.getByRole('dialog', { name: 'New quest' }).waitFor()
  await page.goBack()
  await page.getByRole('dialog', { name: 'New quest' }).waitFor({ state: 'detached', timeout: 3000 })
  ok(page.url().endsWith('/') || page.url().endsWith('#/'), 'back button closes sheet and stays on the same screen')
  await page.getByRole('button', { name: 'New quest' }).click()
  await page.getByRole('dialog', { name: 'New quest' }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'New quest' }).waitFor({ state: 'detached', timeout: 3000 })
  ok(true, 'Escape closes sheet')
  await page.getByRole('button', { name: 'New quest' }).click()
  await page.getByRole('button', { name: 'Create quest' }).click()
  ok(await page.getByText('What do you need to do?').isVisible(), 'empty quest title shows validation error')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'New quest' }).waitFor({ state: 'detached', timeout: 3000 })

  // create quest through FAB: epic custom XP 400 -> level up
  await page.getByRole('button', { name: 'New quest' }).click()
  await page.getByLabel('Quest', { exact: true }).fill('Beat the final boss')
  await page.getByRole('radio', { name: /Epic/ }).click()
  await page.getByLabel(/Custom XP/).fill('400')
  await page.getByRole('radio', { name: /One-off/ }).click()
  await shot('08-quest-form')
  await page.getByRole('button', { name: 'Create quest' }).click()
  await page.getByRole('button', { name: 'Complete Beat the final boss' }).click()
  await page.getByRole('dialog', { name: 'Level up' }).waitFor({ timeout: 3000 })
  await page.waitForTimeout(500)
  await shot('09-levelup')
  ok(/Level 3|Level 4/.test(await text('[role=dialog][aria-label^="Level up"]')), 'level-up cinematic shows new level')
  await page.waitForTimeout(3800)
  await shot('09b-levelup-end')
  ok(await page.getByRole('button', { name: /^(Continue|Next)$/ }).last().isVisible(), 'cinematic reveals Continue after about 4 seconds')
  await page.getByRole('button', { name: 'Skip' }).click()
  ok(await page.getByRole('dialog', { name: /^Level up/ }).waitFor({ state: 'detached', timeout: 1200 }).then(() => true, () => false), 'celebration skips immediately')
  await dismissAll(page)
  await sleep(300)

  // edit + delete quest
  await page.getByRole('link', { name: /^Quests/ }).click()
  await page.getByRole('tab', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Edit quest Beat the final boss' }).click()
  await page.getByLabel('Quest', { exact: true }).fill('Beat the boss (edited)')
  await page.getByRole('button', { name: 'Save changes' }).click()
  ok(await page.getByText('Beat the boss (edited)').first().isVisible(), 'quest edit saved')
  await shot('10-quests-done')
  await page.getByRole('button', { name: 'Edit quest Beat the boss (edited)' }).click()
  await page.getByRole('button', { name: 'Delete quest' }).click()
  await page.getByRole('button', { name: 'Delete quest' }).last().click()
  await sleep(300)
  ok((await page.getByText('Beat the boss (edited)').count()) === 0, 'quest deleted')

  // skills
  await page.getByRole('link', { name: 'Skills' }).click()
  await shot('11-skills')
  await page.getByRole('link', { name: /Quran Memorisation/ }).click()
  await page.getByText('Path').first().waitFor()
  await shot('12-skill-detail')
  await page.getByRole('button', { name: /^Edit Quran/ }).click()
  await page.getByLabel('Name').fill('Quran Hifz')
  await page.getByRole('button', { name: 'Save changes' }).click()
  ok(await page.getByRole('heading', { name: 'Quran Hifz' }).isVisible(), 'skill rename saved')

  await page.getByRole('link', { name: 'Activity' }).click()
  await shot('13-activity')
  ok(await page.getByText('Beat the final boss').first().isVisible(), 'activity history lists completion')
  await page.getByRole('link', { name: 'Profile' }).click()
  await shot('14-profile')

  // ---- V2: bosses ----
  await page.getByRole('link', { name: /^Quests/ }).click()
  await page.getByRole('navigation', { name: 'Quests section' }).getByRole('link', { name: 'Bosses' }).click()
  await page.getByText('No bosses yet').waitFor()
  await page.getByRole('button', { name: 'Boss', exact: true }).click()
  await page.getByRole('button', { name: 'Summon Revision Titan' }).click()
  ok(await page.getByText('Revision Titan').first().isVisible() && /HP 100%/.test(await text('main')), 'boss summoned with full health')
  await shot('15-bosses')
  await page.getByRole('button', { name: 'Boss', exact: true }).click()
  await page.getByRole('radio', { name: 'Custom' }).click()
  await page.getByLabel('Boss name').fill('Tiny Boss')
  await page.getByLabel('How many').fill('1')
  await page.getByRole('button', { name: 'Forge boss' }).click()
  ok(await page.getByText('Tiny Boss').first().isVisible(), 'custom boss created')
  await page.getByRole('navigation', { name: 'Quests section' }).getByRole('link', { name: 'Quests' }).click()
  await page.getByRole('button', { name: /^Complete / }).first().click()
  await page.getByRole('dialog', { name: /Victory/ }).waitFor({ timeout: 4000 })
  await page.waitForTimeout(2300)
  await shot('16-boss-victory')
  ok(/VICTORY/.test(await text('[role=dialog][aria-label^="Victory"]')), 'boss victory screen shows')
  await dismissAll(page)

  // ---- V2: challenge create + share ----
  await page.getByRole('navigation', { name: 'Quests section' }).getByRole('link', { name: 'Challenges' }).click()
  await page.getByText(/Peer-to-peer and self-reported/).waitFor()
  ok(true, 'challenges screen labels results as self-reported')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.getByLabel('Title').fill('Test run')
  await page.getByRole('button', { name: 'Create challenge' }).click()
  await page.getByRole('article', { name: 'Challenge Test run' }).waitFor()
  await shot('17-challenges')
  await page.getByRole('button', { name: 'Invite' }).click()
  await sleep(300)
  const link = await page.evaluate(() => navigator.clipboard.readText())
  ok(/#\/c\/LU1\./.test(link), 'challenge invite link copied')

  // ---- V2: Plus preview ----
  await page.getByRole('link', { name: 'Profile' }).click()
  await page.getByRole('link', { name: /Plus preview/ }).click()
  await page.getByText('Nothing is for sale').waitFor()
  ok(await page.getByText('Product preview').first().isVisible(), 'Plus is clearly a preview with no payment')
  await page.getByRole('switch', { name: 'Premium demo mode' }).click()
  ok(await page.getByText('XP by skill', { exact: true }).isVisible(), 'premium demo mode reveals advanced stats')
  await shot('18-plus')
  await page.getByRole('switch', { name: 'Premium demo mode' }).click()

  // ---- V2: profile identity, appearance, share ----
  await page.getByRole('button', { name: 'Back' }).click()
  ok(await page.getByText('favourite skill').isVisible() && await page.getByText('longest streak').isVisible(), 'profile shows favourite skill and longest streak')
  await page.getByRole('button', { name: /Look/ }).click()
  ok(await page.getByText('Reach level 8').isVisible(), 'locked cosmetic shows how to unlock')
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: /Share stats/ }).click()
  await page.getByRole('img', { name: /Stats card for Alex/ }).waitFor()
  await shot('19-share')
  await page.keyboard.press('Escape')

  // ---- V2: Showcase Mode never touches real data ----
  await page.getByRole('button', { name: /Showcase Mode \(demo\)/ }).click()
  await page.getByText('Sample data, not your progress').waitFor()
  await page.getByRole('link', { name: 'Home' }).click()
  ok(await page.getByText('Sample Hero').first().isVisible(), 'showcase shows sample profile')
  await shot('20-showcase')
  await page.getByRole('button', { name: 'Demo tools' }).click()
  await page.getByRole('button', { name: /Defeat the Revision Titan/ }).click()
  await page.getByRole('dialog', { name: /Victory/ }).waitFor({ timeout: 5000 })
  ok(true, 'showcase demo: boss defeat plays')
  await dismissAll(page)
  await page.getByRole('button', { name: /Exit/ }).click()
  await page.getByText('Alex').first().waitFor()
  ok((await page.getByText('Sample Hero').count()) === 0, 'exit returns to the real profile')
  await page.waitForTimeout(500)
  await page.reload()
  await page.getByText('Alex').first().waitFor()
  ok((await page.getByText('Sample Hero').count()) === 0 && (await page.getByText('Showcase Mode').count()) === 0, 'showcase left nothing in real storage')

  // layout overflow at several sizes
  await page.getByRole('link', { name: 'Home' }).click()
  for (const [w, h] of [[344, 760], [360, 780], [384, 854], [412, 915]]) {
    await page.setViewportSize({ width: w, height: h })
    await sleep(150)
    for (const tab of ['Home', 'Quests', 'Skills', 'Activity', 'Profile']) {
      if (tab === 'Quests') for (const sub of ['Bosses', 'Challenges']) { await page.goto(URL + '#/' + sub.toLowerCase()); await sleep(150); const o = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1 || [...document.querySelectorAll('main')].some((m) => m.scrollWidth > m.clientWidth + 1)); if (o) ok(false, `horizontal overflow on ${sub} @${w}px`) }
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp('^' + tab) }).click()
      await sleep(120)
      const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1 || [...document.querySelectorAll('main')].some((m) => m.scrollWidth > m.clientWidth + 1))
      if (over) ok(false, `horizontal overflow on ${tab} @${w}px`)
    }
  }
  ok(true, 'no horizontal overflow at 344/360/384/412 px')
  await page.setViewportSize({ width: 360, height: 780 })

  // offline
  await page.waitForTimeout(1500)
  await ctx.setOffline(true)
  await page.reload()
  await page.getByText('Alex').first().waitFor({ timeout: 5000 })
  ok(true, 'app loads offline (service worker)')
  await ctx.setOffline(false)

  // reduced motion: flows still work, no particles / confetti rendered
  const rm = await browser.newContext({ viewport: { width: 360, height: 780 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true })
  await rm.grantPermissions(['clipboard-read', 'clipboard-write'])
  const p2 = await rm.newPage()
  await p2.goto(URL + '#/c/' + link.split('#/c/')[1])
  await p2.getByRole('button', { name: 'Start Your Journey' }).click()
  await p2.getByRole('button', { name: 'Begin' }).click()
  await p2.getByLabel('Player name').fill('Calm')
  await p2.getByRole('button', { name: 'Continue' }).click()
  await p2.getByRole('button', { name: 'Continue' }).click()
  await p2.getByRole('button', { name: 'Use suggested skills' }).click()
  await p2.getByRole('button', { name: 'Start my journey' }).click()
  ok(await p2.getByRole('button', { name: 'Accept challenge' }).waitFor({ timeout: 4000 }).then(() => true, () => false), 'shared challenge link survives landing and onboarding')
  await p2.evaluate(() => { location.hash = '#/' })
  await p2.getByRole('button', { name: 'New quest' }).click()
  await p2.getByLabel('Quest', { exact: true }).fill('Big one')
  await p2.getByLabel(/Custom XP/).fill('300')
  await p2.getByRole('radio', { name: /One-off/ }).click()
  await p2.getByRole('button', { name: 'Create quest' }).click()
  await p2.getByRole('button', { name: 'Complete Big one' }).click()
  await p2.getByRole('dialog', { name: 'Level up' }).waitFor({ timeout: 4000 })
  ok(await p2.evaluate(() => (document.documentElement.classList.contains('motion-system') || document.documentElement.classList.contains('reduce-motion'))), 'reduced motion class applied from system setting')
  ok(/Level 2|Level 3/.test(await p2.locator('[role=dialog][aria-label^="Level up"]').first().innerText()) && await p2.getByRole('button', { name: /^(Continue|Next)$/ }).last().isVisible(), 'reduced motion: cinematic shows its content at once')
  await p2.getByRole('button', { name: /^(Continue|Next)$/ }).last().click()
  await dismissAll(p2)

  // friend opens the shared challenge link (it survived onboarding) and reports a result back
  await p2.evaluate((l) => { location.hash = l }, '#/c/' + link.split('#/c/')[1])
  await p2.getByRole('button', { name: 'Accept challenge' }).click()
  await p2.getByRole('article', { name: 'Challenge Test run' }).waitFor()
  ok(await p2.getByText('from Alex').isVisible(), 'friend imported the shared challenge')
  await p2.getByRole('button', { name: 'Share result' }).click()
  await sleep(300)
  const res = await p2.evaluate(() => navigator.clipboard.readText())
  ok(/#\/r\/LU1R\./.test(res), 'result link copied')
  await page.goto(URL + '#/r/' + res.split('#/r/')[1])
  await page.getByRole('button', { name: 'Add to my challenge' }).click()
  await page.getByRole('article', { name: 'Challenge Test run' }).waitFor()
  ok(await page.getByText('self-reported', { exact: true }).first().isVisible(), 'friend result added and labelled self-reported')
  await shot('21-standings')
  await rm.close()

  ok(errors.length === 0, `no console/page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`)
} catch (e) {
  console.error(e); failures++
  await page.screenshot({ path: `${OUT}/error.png` }).catch(() => {})
} finally {
  await browser.close(); server.kill()
}
console.log(failures ? `\n${failures} FAILED` : '\nAll e2e checks passed')
process.exit(failures ? 1 : 0)
