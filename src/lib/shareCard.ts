import { novaSvgInner, type NovaLook } from '../components/fx/novaArt'
import { sceneGround, sceneInner } from '../components/art/scenes'

const F = "font-family=\"'Plus Jakarta Sans','Segoe UI',Roboto,sans-serif\""
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const cut = (s: string, n: number) => esc(s.length > n ? `${s.slice(0, n - 1)}…` : s)
const num = (n: number) => n.toLocaleString('en-GB')
const text = (x: number, y: number, s: string, size: number, o: { fill?: string; w?: number; end?: boolean; mid?: boolean } = {}) =>
  `<text x="${x}" y="${y}" ${F} font-size="${size}" font-weight="${o.w ?? 500}" fill="${o.fill ?? '#ECEEF7'}"${o.end ? ' text-anchor="end"' : o.mid ? ' text-anchor="middle"' : ''}>${s}</text>`

/** Everything the companion needs to look exactly as it does in the app. */
export interface CardLook extends NovaLook { stage: number; bg: string }

/** 1080x1350 frame shared by every card: the player's backdrop above, facts below. No external fonts or images. */
function frame(look: CardLook, sample: boolean | undefined, body: string): string {
  const g = sceneGround(look.bg)
  const { bg, stage, ...nova } = look
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g}" stop-opacity="0"/><stop offset="1" stop-color="${g}"/></linearGradient><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g}" stop-opacity=".92"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></linearGradient><clipPath id="top"><rect width="1080" height="720"/></clipPath></defs>
<rect width="1080" height="1350" fill="${g}"/>
<g clip-path="url(#top)"><svg x="0" y="0" width="1080" height="720" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice">${sceneInner(bg, 'cardbg')}</svg></g>
<rect width="1080" height="210" fill="url(#sky)"/>
<rect y="330" width="1080" height="230" fill="url(#fade)"/><rect y="559" width="1080" height="165" fill="${g}"/>
<g transform="translate(600 226) scale(3.6)">${novaSvgInner({ mood: 'proud', stage, uid: 'cardnova', ...nova })}</g>
${text(72, 112, 'Level Up', 38, { w: 800 })}${sample ? text(1008, 112, 'Sample data', 30, { w: 700, fill: '#F5C451', end: true }) : ''}
${body}</svg>`
}

export interface HeroCard { look: CardLook; name: string; title: string; level: number; totalXp: number; progress: number; streakBest: number; quests: number; bosses: number; regions: number; favourite?: string; sample?: boolean }
export function shareCardSvg(d: HeroCard): string {
  const stat = (x: number, y: number, v: string, l: string) => text(x, y, v, 76, { w: 800 }) + text(x, y + 44, l, 30, { fill: '#B4BAD2' })
  return frame(d.look, d.sample, `
${text(72, 610, cut(d.title, 26), 38, { w: 700, fill: '#F5C451' })}${text(68, 706, cut(d.name, 15), 96, { w: 800 })}
${text(72, 800, `Level ${d.level}`, 50, { w: 800 })}${text(1008, 800, `${num(d.totalXp)} XP`, 38, { w: 600, end: true, fill: '#D5D9EA' })}
<rect x="72" y="826" width="936" height="20" rx="4" fill="#fff" fill-opacity=".14"/><rect x="72" y="826" width="${(936 * Math.max(0.03, d.progress)).toFixed(0)}" height="20" rx="4" fill="#F5C451"/>
${stat(72, 978, num(d.quests), 'missions completed')}${stat(570, 978, num(d.streakBest), 'day best streak')}
${stat(72, 1130, num(d.bosses), 'bosses defeated')}${stat(570, 1130, num(d.regions), 'worlds charted')}
${text(72, 1282, 'Strongest skill', 30, { fill: '#B4BAD2' })}${text(1008, 1282, cut(d.favourite ?? 'Still exploring', 24), 38, { w: 700, end: true })}`)
}

export interface WeekCard { look: CardLook; name: string; range: string; xp: number; quests: number; days: number; delta: number; over: boolean; top?: string; perDay: number[]; labels: string[]; sample?: boolean }
export function weekCardSvg(d: WeekCard): string {
  const max = Math.max(1, ...d.perDay)
  const bars = d.perDay.map((v, i) => {
    const h = v ? Math.max(12, (v / max) * 220) : 6, x = 72 + i * 134
    return `<rect x="${x}" y="${(1140 - h).toFixed(0)}" width="96" height="${h.toFixed(0)}" rx="8" fill="${v ? '#A996FF' : '#fff'}" fill-opacity="${v ? 1 : 0.18}"/>${text(x + 48, 1184, d.labels[i], 30, { mid: true, fill: '#B4BAD2' })}`
  }).join('')
  const change = d.delta > 0 ? `${num(d.delta)} XP up on the week before` : d.delta === 0 ? 'Level with the week before' : d.over ? 'A lighter week, and that is fine' : 'More to come'
  return frame(d.look, d.sample, `
${text(72, 610, `${cut(d.name, 14)}’s week`, 38, { w: 700, fill: '#F5C451' })}${text(68, 706, `${num(d.xp)} XP`, 96, { w: 800 })}
${text(72, 772, d.range, 34, { fill: '#D5D9EA' })}
${text(72, 850, `${d.quests} ${d.quests === 1 ? 'mission' : 'missions'} on ${d.days} ${d.days === 1 ? 'day' : 'days'}. ${change}.`, 32, { fill: '#D5D9EA' })}
${bars}
${text(72, 1282, 'Trained most', 30, { fill: '#B4BAD2' })}${text(1008, 1282, cut(d.top ?? 'A bit of everything', 24), 38, { w: 700, end: true })}`)
}

export interface ChallengeCardData { look: CardLook; title: string; skill: string; target: number; days: number; creator: string; team: boolean; rows: { name: string; value: number; me?: boolean }[]; sample?: boolean }
export function challengeCardSvg(d: ChallengeCardData): string {
  const rows = d.rows.slice(0, 4).map((r, i) => {
    const y = 946 + i * 82
    return text(72, y, cut(r.name, 18), 36, { w: 700 }) + text(1008, y, `${r.value}${d.team ? '' : `/${d.target}`}`, 36, { w: 700, end: true })
      + `<rect x="72" y="${y + 16}" width="936" height="12" rx="3" fill="#fff" fill-opacity=".14"/><rect x="72" y="${y + 16}" width="${(936 * Math.min(1, r.value / d.target)).toFixed(0)}" height="12" rx="3" fill="${r.me ? '#F5C451' : '#A996FF'}"/>`
  }).join('')
  const words = d.title.split(' '); const lines = ['', '']
  for (const w of words) { const k = lines[0].length + w.length < 24 && !lines[1] ? 0 : 1; lines[k] = `${lines[k]} ${w}`.trim() }
  return frame(d.look, d.sample, `
${text(72, 590, `${cut(d.creator, 16)} calls for ${d.team ? 'a team' : 'a rival'}`, 38, { w: 700, fill: '#F5C451' })}
${text(70, 674, cut(lines[0], 26), 68, { w: 800 })}${lines[1] ? text(70, 750, cut(lines[1], 26), 68, { w: 800 }) : ''}
${text(72, lines[1] ? 822 : 752, `${d.target} ${esc(d.skill === 'Any skill' ? '' : cut(d.skill, 18) + ' ')}missions${d.team ? ' together' : ''} in ${d.days} days`, 38, { fill: '#D5D9EA' })}
${rows}${text(72, 1304, 'Results are self-reported', 28, { fill: '#B4BAD2' })}`)
}

export async function cardToPng(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('render')); img.src = url })
    const c = document.createElement('canvas')
    c.width = 1080; c.height = 1350
    c.getContext('2d')!.drawImage(img, 0, 0, 1080, 1350)
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))
  } finally { URL.revokeObjectURL(url) }
}
