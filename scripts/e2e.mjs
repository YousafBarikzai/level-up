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
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` })
const text = (sel) => page.locator(sel).first().innerText()

try {
  await page.goto(URL)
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
  ok(/Level 3|Level 4/.test(await text('[aria-label="Level up"]')), 'level-up overlay shows new level')
  await page.getByRole('button', { name: /Continue|Next/ }).click()
  await page.getByRole('dialog', { name: 'Level up' }).waitFor({ state: 'visible', timeout: 1500 }).then(async () => { await page.getByRole('button', { name: /Continue|Next/ }).click() }).catch(() => {})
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

  // layout overflow at several sizes
  await page.getByRole('link', { name: 'Home' }).click()
  for (const [w, h] of [[344, 760], [360, 780], [384, 854], [412, 915]]) {
    await page.setViewportSize({ width: w, height: h })
    await sleep(150)
    for (const tab of ['Home', 'Quests', 'Skills', 'Activity', 'Profile']) {
      await page.getByRole('link', { name: new RegExp('^' + tab) }).click()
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
  const p2 = await rm.newPage()
  await p2.goto(URL)
  await p2.getByRole('button', { name: 'Begin' }).click()
  await p2.getByLabel('Player name').fill('Calm')
  await p2.getByRole('button', { name: 'Continue' }).click()
  await p2.getByRole('button', { name: 'Continue' }).click()
  await p2.getByRole('button', { name: 'Use suggested skills' }).click()
  await p2.getByRole('button', { name: 'Start my journey' }).click()
  await p2.getByRole('button', { name: 'New quest' }).click()
  await p2.getByLabel('Quest', { exact: true }).fill('Big one')
  await p2.getByLabel(/Custom XP/).fill('300')
  await p2.getByRole('radio', { name: /One-off/ }).click()
  await p2.getByRole('button', { name: 'Create quest' }).click()
  await p2.getByRole('button', { name: 'Complete Big one' }).click()
  await p2.getByRole('dialog', { name: 'Level up' }).waitFor({ timeout: 4000 })
  ok((await p2.locator('[aria-label="Level up"] span[style*="shower"]').count()) === 0, 'reduced motion: no confetti')
  await p2.getByRole('button', { name: /Continue|Next/ }).click()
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
