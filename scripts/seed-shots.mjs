// Visual QA: seeds a populated account and screenshots every tab. Usage: npm run build && node scripts/seed-shots.mjs
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const OUT = process.env.SHOTS ?? '/tmp/levelup-shots'
mkdirSync(OUT, { recursive: true })
const PORT = 4174
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 50; i++) { try { await fetch(`http://localhost:${PORT}/`); break } catch { await sleep(200) } }

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 384, height: 854 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await ctx.addInitScript(() => {
  if (localStorage.getItem('levelup.state.v1')) return
  const pad = (n) => String(n).padStart(2, '0')
  const ld = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d }
  const mk = (id, name, icon, color, category, order) => ({ id, name, icon, color, category, archived: false, createdAt: new Date().toISOString(), order })
  const skills = {
    s1: mk('s1', 'Quran Memorisation', 'BookMarked', '#19D9A2', 'Faith', 0),
    s2: mk('s2', 'Arabic', 'Languages', '#F5B83D', 'Learning', 1),
    s3: mk('s3', 'Football', 'Goal', '#9BD94A', 'Sport', 2),
    s4: mk('s4', 'Calisthenics', 'Dumbbell', '#FF8A4C', 'Fitness', 3),
    s5: mk('s5', 'Academic Revision', 'GraduationCap', '#6D7CFF', 'Learning', 4),
  }
  const q = (id, title, skillIds, difficulty, recurrence, tier = 'side', extra = {}) => ({ id, title, skillIds, difficulty, recurrence, tier, archived: false, createdAt: new Date(2026, 0, 1, 0, 0, +id.slice(1)).toISOString(), ...extra })
  const quests = {
    q1: q('q1', 'Memorise 3 ayat of Surah Al-Mulk', ['s1'], 'medium', 'daily', 'main'),
    q2: q('q2', 'Learn 5 new Arabic words', ['s2'], 'easy', 'daily'),
    q3: q('q3', 'Push-up and pull-up session', ['s4'], 'medium', 'daily'),
    q4: q('q4', 'Ball-control drills', ['s3'], 'medium', 'weekly'),
    q5: q('q5', 'Revise maths past paper', ['s5'], 'hard', 'once', 'main', { dueDate: ld(daysAgo(1)) }),
    q6: q('q6', 'Cook a meal from scratch', [], 'medium', 'weekly'),
  }
  const completions = []
  let id = 0
  const add = (n, qid, xp, h) => { const d = daysAgo(n); d.setHours(h, 15); const qq = quests[qid]; completions.push({ id: 'c' + ++id, questId: qid, questTitle: qq.title, skillIds: qq.skillIds, xp, baseXp: xp, completedAt: d.toISOString(), date: ld(d) }) }
  for (let n = 1; n <= 9; n++) { add(n, 'q1', 55, 6); add(n, 'q2', 28, 8); if (n % 2) add(n, 'q3', 55, 17) }
  add(2, 'q4', 55, 16)
  add(0, 'q2', 30, 8)
  localStorage.setItem('levelup.state.v1', JSON.stringify({
    schemaVersion: 1, seenMilestones: ['first-quest', 'streak-3', 'streak-7'], skills, quests, completions,
    profile: { id: 'p', name: 'Alex', avatarIcon: 'Rocket', avatarColor: '#19D9A2', createdAt: new Date().toISOString(), settings: { weekStartsOn: 1, sound: true, haptics: true, reducedMotion: 'system' } },
  }))
})
const page = await ctx.newPage()
const errs = []; page.on('pageerror', (e) => errs.push(String(e)))
await page.goto(`http://localhost:${PORT}/`)
await page.getByText('Alex').first().waitFor()
const tabs = [['Home', 'home'], ['Quests', 'quests'], ['Skills', 'skills'], ['Activity', 'activity'], ['Profile', 'profile']]
for (const [t, f] of tabs) {
  await page.getByRole('link', { name: new RegExp('^' + t) }).click()
  await sleep(700)
  await page.screenshot({ path: `${OUT}/seed-${f}.png` })
  if (t === 'Home' || t === 'Profile') { await page.screenshot({ path: `${OUT}/seed-${f}-full.png`, fullPage: false }) }
}
await page.getByRole('link', { name: /^Skills/ }).click(); await sleep(400)
await page.getByRole('link', { name: /Quran Memorisation/ }).click(); await sleep(700)
await page.screenshot({ path: `${OUT}/seed-skill-detail.png` })
console.log('errors:', errs.length ? errs : 'none')
await browser.close(); server.kill()
