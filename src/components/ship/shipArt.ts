import type { ShipColors } from '../../domain/types'

/**
 * The player's ship, drawn in code from the top with the nose up (200 x 250).
 * Class decides the hull, marks decide how much hardware is bolted on, looks decide its style.
 */
export interface ShipLook {
  cls: number
  engineMk: number; wingsMk: number; shieldMk: number; cockpitMk: number
  paint: string; colors?: ShipColors | null; finish: string
  engine: string; wings: string; shield: string; cockpit: string
}
export interface ShipOpts extends ShipLook { uid: string; thrust: 'off' | 'idle' | 'full'; shieldOn: boolean; pilot?: string }

export const PAINTS: Record<string, ShipColors> = {
  comet: { hull: '#E9ECFA', trim: '#7C5CFF', glow: '#8CF7D6' }, dusk: { hull: '#6E5BD6', trim: '#E4D9FF', glow: '#C9B6FF' }, ember: { hull: '#D9553B', trim: '#FFE0B0', glow: '#FFC46B' },
  tide: { hull: '#2F7FB8', trim: '#C9F3FF', glow: '#7DF0FF' }, moss: { hull: '#4E8F55', trim: '#E9F7B8', glow: '#C5FF8A' }, rose: { hull: '#E27FA6', trim: '#FFF0F6', glow: '#FFC4DC' },
  night: { hull: '#2A3150', trim: '#19D9A2', glow: '#19D9A2' }, gold: { hull: '#D9A43A', trim: '#FFF6D6', glow: '#FFE28A' },
}
export const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const x = p(a), y = p(b)
  return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('')
}

// ---------- hulls: half profiles, x measured from the centre line ----------
interface Hull { top: number; tail: number; half: string; w: number; cy: number; wingY: number; nozzles: number[] }
const HULLS: Hull[] = [
  { top: 64, tail: 168, w: 24, cy: 104, wingY: 118, nozzles: [0], half: 'C 15 68 25 92 25 122 C 25 146 19 160 12 168' },
  { top: 50, tail: 172, w: 26, cy: 98, wingY: 112, nozzles: [-9, 9], half: 'C 13 58 22 84 24 112 L 31 142 C 31 156 24 166 16 172' },
  { top: 40, tail: 176, w: 30, cy: 94, wingY: 110, nozzles: [-11, 11], half: 'C 9 50 16 72 19 96 L 31 120 L 33 154 L 22 176' },
  { top: 32, tail: 180, w: 34, cy: 92, wingY: 108, nozzles: [-16, 0, 16], half: 'L 8 44 C 14 62 18 80 20 98 L 36 120 L 39 154 L 29 166 L 25 180' },
  { top: 24, tail: 184, w: 38, cy: 90, wingY: 108, nozzles: [-20, 0, 20], half: 'L 7 40 C 14 58 17 78 21 94 L 31 102 L 43 126 L 45 156 L 33 170 L 29 184' },
  { top: 14, tail: 188, w: 44, cy: 90, wingY: 108, nozzles: [-24, -8, 8, 24], half: 'L 5 42 L 12 62 C 17 80 21 92 25 100 L 38 106 L 51 132 L 51 158 L 38 172 L 32 188' },
]
/** turns a half profile into a path on one side of the centre line */
const side = (h: Hull, k: 1 | -1, close = true) => {
  let i = 0
  const d = h.half.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 ? n : String(100 + k * +n)))
  return `M100 ${h.top} ${d}${close ? ` L100 ${h.tail} Z` : ''}`
}
/** a shape given as offsets from the centre, drawn on both sides */
const both = (path: string, f: (d: string, k: 1 | -1) => string) => [1, -1].map((k) => {
  let i = 0
  return f(path.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 ? n : (100 + k * +n).toFixed(1))), k as 1 | -1)
}).join('')

// ---------- wings ----------
function wings(style: string, mk: number, cls: number, h: Hull, c: ShipColors, u: string): string {
  const s = 34 + mk * 5 + cls * 3, x = h.w - 8, y = h.wingY
  const fill = `url(#${u}w)`, edge = mix(c.hull, '#05070F', 0.55)
  const body = (d: string) => both(d, (p, k) => `<path d="${p}" fill="${k === 1 ? `url(#${u}wd)` : fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>`)
  const stripe = (d: string, w = 3) => both(d, (p) => `<path d="${p}" fill="none" stroke="${c.trim}" stroke-width="${w}" stroke-linecap="round" opacity=".95"/>`)
  let out = '', tip: [number, number] = [x + s, y + 50]
  switch (style) {
    case 'delta': out = body(`M${x - 6} ${y - 16} L${x + s} ${y + 52} L${x + s - 4} ${y + 58} L${x - 6} ${y + 46} Z`) + stripe(`M${x + 6} ${y + 6} L${x + s - 8} ${y + 50}`); tip = [x + s, y + 52]; break
    case 'manta': out = body(`M${x - 6} ${y - 10} C${x + s * 0.5} ${y - 14} ${x + s} ${y + 6} ${x + s * 1.08} ${y + 60} C${x + s * 0.74} ${y + 34} ${x + s * 0.36} ${y + 34} ${x - 6} ${y + 46} Z`) + stripe(`M${x + 8} ${y + 2} C${x + s * 0.5} ${y} ${x + s * 0.86} ${y + 18} ${x + s} ${y + 42}`); tip = [x + s * 1.06, y + 56]; break
    case 'dragonfly': out = both(`M${x - 4} ${y - 4} C${x + s * 0.4} ${y - 30} ${x + s} ${y - 26} ${x + s * 1.05} ${y - 10} C${x + s} ${y + 4} ${x + s * 0.4} ${y + 10} ${x - 4} ${y + 8} Z M${x - 4} ${y + 18} C${x + s * 0.36} ${y + 10} ${x + s * 0.82} ${y + 26} ${x + s * 0.86} ${y + 42} C${x + s * 0.76} ${y + 52} ${x + s * 0.3} ${y + 44} ${x - 4} ${y + 32} Z`, (p) => `<path d="${p}" fill="${c.glow}" fill-opacity=".34" stroke="${c.trim}" stroke-width="2"/>`) + stripe(`M${x} ${y + 2} L${x + s * 0.9} ${y - 12} M${x} ${y + 25} L${x + s * 0.74} ${y + 38}`, 1.4); tip = [x + s * 1.03, y - 10]; break
    case 'blade': out = body(`M${x - 6} ${y + 14} L${x + s} ${y - 30} L${x + s + 5} ${y - 48} L${x + s + 6} ${y - 6} L${x - 6} ${y + 50} Z`) + stripe(`M${x + 4} ${y + 24} L${x + s} ${y - 14}`); tip = [x + s + 5, y - 44]; break
    case 'phoenix': out = [0, 1, 2, 3].map((i) => both(`M${x - 6} ${y - 12 + i * 11} C${x + s * 0.5} ${y - 18 + i * 14} ${x + s * (1.05 - i * 0.14)} ${y + i * 14} ${x + s * (1.12 - i * 0.18)} ${y + 34 + i * 9} C${x + s * (0.8 - i * 0.12)} ${y + 18 + i * 12} ${x + s * 0.4} ${y + 12 + i * 11} ${x - 6} ${y + 14 + i * 10} Z`, (p) => `<path d="${p}" fill="${i % 2 ? c.trim : fill}" stroke="${edge}" stroke-width="1.4"/>`)).reverse().join(''); tip = [x + s * 1.1, y + 32]; break
    default: out = body(`M${x - 6} ${y - 4} L${x + s} ${y + 44} L${x + s} ${y + 58} L${x - 6} ${y + 40} Z`) + stripe(`M${x + 6} ${y + 14} L${x + s - 5} ${y + 46}`)
  }
  const [tx, ty] = tip
  // cargo pods and extra fins make each mark visible at a glance
  if (mk >= 2) out += both(`M${tx} ${ty}`, (p) => { const [, a, b] = p.match(/M(\S+) (\S+)/)!; return `<circle class="sh-blink" cx="${a}" cy="${b}" r="3" fill="${c.glow}"/><circle class="sh-blink" cx="${a}" cy="${b}" r="7" fill="${c.glow}" opacity=".25"/>` })
  if (mk >= 3) out += both(`M${x + s * 0.42} ${y + 8}`, (p) => { const [, a, b] = p.match(/M(\S+) (\S+)/)!; return `<g transform="translate(${a} ${b})"><rect x="-5.5" y="-10" width="11" height="42" rx="5.5" fill="url(#${u}h)" stroke="${edge}" stroke-width="1.4"/><rect x="-5.5" y="4" width="11" height="5" fill="${c.trim}"/><circle cy="-5" r="2" fill="${c.glow}"/></g>` })
  if (mk >= 4) out += both(`M${x - 4} ${y + 40} L${x + s * 0.44} ${y + 74} L${x + s * 0.34} ${y + 78} L${x - 8} ${y + 62} Z`, (p) => `<path d="${p}" fill="${c.trim}" stroke="${edge}" stroke-width="1.4"/>`)
  if (mk >= 5) out += both(`M${tx} ${ty} L${tx + 6} ${ty + 20}`, (p) => `<path d="${p}" stroke="${c.glow}" stroke-width="3.4" stroke-linecap="round" class="sh-blink"/>`)
  return out
}

// ---------- engines ----------
const FLAMES: Record<string, [string, string, string]> = {
  pulse: ['#7C5CFF', '#A9D8FF', '#FFFFFF'], ion: ['#1FA8FF', '#7DF0FF', '#FFFFFF'], fusion: ['#FF6A2B', '#FFC46B', '#FFF6D6'], solar: ['#F5A21B', '#FFE28A', '#FFFFFF'], comet: ['#19D9A2', '#B8FFE8', '#FFFFFF'],
}
export const flameOf = (engine: string) => FLAMES[engine] ?? FLAMES.pulse
function engines(o: ShipOpts, h: Hull, c: ShipColors): { flames: string; nozzles: string } {
  const [f1, f2, f3] = flameOf(o.engine)
  const at: [number, number, number][] = h.nozzles.map((x) => [x, h.tail - 4, 1])
  if (o.engineMk >= 3) at.push([-(h.w + 7), h.wingY + 46, 0.72], [h.w + 7, h.wingY + 46, 0.72])
  if (o.engineMk >= 5) at.push([-(h.w + 20), h.wingY + 42, 0.6], [h.w + 20, h.wingY + 42, 0.6])
  const dark = mix(c.hull, '#05070F', 0.72)
  const wide = o.engine === 'fusion' ? 1.35 : o.engine === 'ion' ? 0.85 : 1
  const len = (18 + o.engineMk * 5) * (o.thrust === 'full' ? 2.1 : o.thrust === 'off' ? 0 : 1) * (o.engine === 'comet' ? 1.25 : 1)
  const flames = o.thrust === 'off' ? '' : at.map(([x, y, k], i) => {
    const w = 7 * k * wide, l = len * k, X = 100 + x, Y = y + 9 * k
    const rings = o.engine === 'ion' ? [0.35, 0.62, 0.86].map((t, j) => `<ellipse cx="${X}" cy="${Y + l * t}" rx="${w * (1.5 - j * 0.3)}" ry="${2.4 * k}" fill="none" stroke="${f2}" stroke-width="1.8" opacity="${0.9 - j * 0.22}"/>`).join('') : ''
    const sparks = o.engine === 'solar' || o.engine === 'comet' ? `<circle class="sh-spark" cx="${X - w}" cy="${Y + l * 0.7}" r="1.8" fill="${f2}"/><circle class="sh-spark" style="animation-delay:.35s" cx="${X + w}" cy="${Y + l * 0.9}" r="1.5" fill="${f2}"/>` : ''
    const drop = (rw: number, rl: number, col: string, op: number) => `<path d="M${X - rw} ${Y} C${X - rw * 1.3} ${Y + rl * 0.45} ${X - rw * 0.4} ${Y + rl * 0.8} ${X} ${Y + rl} C${X + rw * 0.4} ${Y + rl * 0.8} ${X + rw * 1.3} ${Y + rl * 0.45} ${X + rw} ${Y} Z" fill="${col}" opacity="${op}"/>`
    return `<g class="sh-flame" style="animation-delay:${(i * 0.07).toFixed(2)}s">${drop(w * 1.5, l * 1.18, f1, 0.35)}${drop(w, l, f1, 0.9)}${drop(w * 0.66, l * 0.72, f2, 1)}${drop(w * 0.34, l * 0.42, f3, 1)}</g>${rings}${sparks}`
  }).join('')
  const nozzles = at.map(([x, y, k]) => `<g transform="translate(${100 + x} ${y}) scale(${k})"><path d="M-7 -8 H7 L${9 * wide} 10 H${-9 * wide} Z" fill="${dark}" stroke="#05070F" stroke-width="1.2"/><path d="M-7.6 -1 H7.6" stroke="${c.trim}" stroke-width="2.4"/><rect x="${-8 * wide}" y="8" width="${16 * wide}" height="3" rx="1.5" fill="${o.thrust === 'off' ? '#3a4160' : f2}"/></g>`).join('')
  return { flames, nozzles }
}

// ---------- cockpit ----------
function cockpit(o: ShipOpts, h: Hull, c: ShipColors, u: string): string {
  const y = h.cy, s = 1 + (o.cls - 1) * 0.05
  const glass = `url(#${u}g)`, rim = mix(c.hull, '#05070F', 0.6)
  const shapes: Record<string, string> = {
    dome: `<ellipse cx="0" cy="0" rx="11" ry="16" fill="${glass}" stroke="${rim}" stroke-width="2.4"/>`,
    visor: `<path d="M-15 -4 Q0 -16 15 -4 L12 8 Q0 1 -12 8 Z" fill="${glass}" stroke="${rim}" stroke-width="2.4" stroke-linejoin="round"/>`,
    spire: `<path d="M0 -32 C9 -14 11 0 8 14 H-8 C-11 0 -9 -14 0 -32 Z" fill="${glass}" stroke="${rim}" stroke-width="2.4" stroke-linejoin="round"/>`,
    panorama: `<path d="M-14 -10 L0 -18 L14 -10 L15 10 L0 17 L-15 10 Z" fill="${glass}" stroke="${rim}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-14 -10 L15 10 M14 -10 L-15 10 M0 -18 V17" stroke="${rim}" stroke-width="1.2" opacity=".7"/>`,
    prism: `<path d="M0 -24 L13 -2 L0 18 L-13 -2 Z" fill="${glass}" stroke="${rim}" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 -24 L4 -2 L0 18 L-4 -2 Z" fill="#fff" opacity=".28"/>`,
  }
  const pilot = o.pilot ? `<g class="sh-pilot"><circle cx="0" cy="1" r="6.2" fill="#F4F5FF"/><rect x="-4.6" y="-2" width="9.2" height="5" rx="2.5" fill="#0A0D18"/><circle cx="-2" cy=".5" r="1.2" fill="${o.pilot}"/><circle cx="2" cy=".5" r="1.2" fill="${o.pilot}"/></g>` : ''
  // the scanner grows with every mark: mast, dish, sweep
  const mast = o.cockpitMk >= 2 ? `<path d="M0 22 V34" stroke="${c.trim}" stroke-width="2.6"/><path d="M-8 33 Q0 42 8 33" fill="none" stroke="${c.trim}" stroke-width="2.8" stroke-linecap="round"/>` : ''
  const dot = o.cockpitMk >= 3 ? `<circle class="sh-blink" cx="0" cy="33" r="3" fill="${c.glow}"/>` : ''
  const sweep = o.cockpitMk >= 4 ? `<circle class="sh-ping" cx="0" cy="0" r="22" fill="none" stroke="${c.glow}" stroke-width="1.6"/>` : ''
  return `<g transform="translate(100 ${y}) scale(${s})">${mast}${dot}${shapes[o.cockpit] ?? shapes.dome}${pilot}<path d="M-6 -9 Q-8 -2 -6 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".75"/>${sweep}</g>`
}

// ---------- shield ----------
function shield(style: string, mk: number, u: string): string {
  const col: Record<string, string> = { halo: '#8CF7D6', hex: '#7DB7FF', petal: '#FF9CC2', aegis: '#F5C451', aurora: '#B388FF' }
  const c = col[style] ?? col.halo, op = 0.34 + mk * 0.12, w = 1.6 + mk * 0.5
  const base = `<ellipse cx="100" cy="122" rx="94" ry="112" fill="url(#${u}s)" opacity="${op}"/>`
  const petals = (n: number, d: string) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${(i * 360) / n} 100 122)" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`).join('')
  const art: Record<string, string> = {
    halo: `<ellipse cx="100" cy="122" rx="94" ry="112" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${mk > 2 ? '0' : '60 14'}" opacity="${op}"/>`,
    hex: `<ellipse cx="100" cy="122" rx="94" ry="112" fill="url(#${u}x)" stroke="${c}" stroke-width="${w}" opacity="${op}"/>`,
    petal: petals(8, 'M100 12 C122 26 122 44 100 52 C78 44 78 26 100 12 Z'),
    aegis: petals(4, 'M58 24 Q100 0 142 24 L134 38 Q100 18 66 38 Z') + `<ellipse cx="100" cy="122" rx="94" ry="112" fill="none" stroke="${c}" stroke-width="1" opacity=".3"/>`,
    aurora: [0, 1, 2].map((i) => `<ellipse class="sh-aurora" style="animation-delay:${-i * 1.6}s" cx="100" cy="122" rx="${94 - i * 7}" ry="${112 - i * 8}" fill="none" stroke="${['#B388FF', '#8CF7D6', '#7DB7FF'][i]}" stroke-width="${w}" stroke-dasharray="130 60" opacity="${op}"/>`).join(''),
  }
  return `<g class="sh-shield">${base}${art[style] ?? art.halo}</g>`
}

export function shipSvg(o: ShipOpts): string {
  const h = HULLS[Math.min(HULLS.length, Math.max(1, o.cls)) - 1], u = o.uid
  const c = o.paint === 'custom' && o.colors ? o.colors : PAINTS[o.paint] ?? PAINTS.comet
  const lit = mix(c.hull, '#FFFFFF', 0.35), low = mix(c.hull, '#0B1030', 0.42), ink = mix(c.hull, '#05070F', 0.62)
  const chrome = o.finish === 'chrome'
  const stops = chrome
    ? `<stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${mix(c.hull, '#fff', 0.5)}"/><stop offset=".48" stop-color="${mix(c.hull, '#0B1030', 0.55)}"/><stop offset=".56" stop-color="#fff"/><stop offset="1" stop-color="${low}"/>`
    : `<stop offset="0" stop-color="${lit}"/><stop offset=".5" stop-color="${c.hull}"/><stop offset="1" stop-color="${low}"/>`
  const defs = `<defs>
<linearGradient id="${u}h" x1="0" y1="0" x2="1" y2=".25">${stops}</linearGradient>
<linearGradient id="${u}w" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lit}"/><stop offset="1" stop-color="${mix(c.hull, '#0B1030', 0.2)}"/></linearGradient>
<linearGradient id="${u}wd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.hull}"/><stop offset="1" stop-color="${low}"/></linearGradient>
<linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(c.glow, '#FFFFFF', 0.45)}"/><stop offset=".55" stop-color="${mix(c.glow, '#0B1030', 0.45)}"/><stop offset="1" stop-color="#0A0D18"/></linearGradient>
<radialGradient id="${u}s"><stop offset=".62" stop-color="#8CF7D6" stop-opacity="0"/><stop offset="1" stop-color="#A9D8FF" stop-opacity=".5"/></radialGradient>
<pattern id="${u}x" width="24" height="41.6" patternUnits="userSpaceOnUse"><path d="M12 0 L24 6.9 V20.8 L12 27.7 L0 20.8 V6.9 Z M12 27.7 V41.6 M0 20.8 L-12 27.7 M24 20.8 L36 27.7" fill="none" stroke="#7DB7FF" stroke-width="1" opacity=".55"/></pattern>
<pattern id="${u}c" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0 M-1 1 L1 -1 M5 7 L7 5" stroke="#05070F" stroke-width="1.8" opacity=".55"/></pattern>
<clipPath id="${u}k"><path d="${side(h, 1)}"/><path d="${side(h, -1)}"/></clipPath></defs>`
  const e = engines(o, h, c)
  const hull = `<path d="${side(h, -1)}" fill="url(#${u}h)"/><path d="${side(h, 1)}" fill="${chrome ? `url(#${u}h)` : `url(#${u}wd)`}"/>`
  const mid = (h.top + h.tail) / 2
  let skin = ''
  if (o.finish === 'carbon') skin = `<rect x="40" y="0" width="120" height="250" fill="url(#${u}c)"/>`
  if (o.finish === 'crystal') skin = [[-30, 0, 0.3], [8, 26, 0.22], [-14, 58, 0.34], [18, 74, 0.2], [-34, 96, 0.26], [4, 112, 0.3]].map(([x, y, a]) => `<path d="M${100 + x} ${h.top + y} l26 14 l-14 30 l-24 -12 Z" fill="#fff" opacity="${a}"/>`).join('')
  // livery: a spine, a chevron, and panel lines so the hull reads as built, not drawn
  const livery = `<path d="M100 ${h.top + 4} L${100 - 4 - o.cls} ${h.top + 34} L100 ${h.top + 27} L${104 + o.cls} ${h.top + 34} Z" fill="${c.trim}"/>
<path d="M60 ${mid + 34} L100 ${mid + 18} L140 ${mid + 34} L140 ${mid + 43} L100 ${mid + 27} L60 ${mid + 43} Z" fill="${c.trim}"/>
<path d="M100 ${mid + 27} V${h.tail}" stroke="${ink}" stroke-width="1.2" opacity=".6"/><path d="M60 ${mid + 50} H140 M60 ${h.tail - 16} H140" stroke="${ink}" stroke-width="1" opacity=".45"/>
${o.cls >= 3 ? `<rect x="${100 - h.w + 10}" y="${mid + 46}" width="5" height="16" rx="2.5" fill="${c.glow}" class="sh-blink"/><rect x="${100 + h.w - 15}" y="${mid + 46}" width="5" height="16" rx="2.5" fill="${c.glow}" class="sh-blink"/>` : ''}
${o.cls >= 5 ? `<path d="M${100 - 13} ${mid + 6} L100 ${mid} L113 ${mid + 6}" stroke="${c.glow}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : ''}`
  const line = `<path d="${side(h, -1, false)}" fill="none" stroke="${o.finish === 'gilded' ? '#F5C451' : ink}" stroke-width="${o.finish === 'gilded' ? 3.2 : 2}" stroke-linejoin="round"/><path d="${side(h, 1, false)}" fill="none" stroke="${o.finish === 'gilded' ? '#F5C451' : ink}" stroke-width="${o.finish === 'gilded' ? 3.2 : 2}" stroke-linejoin="round"/>`
  const guns = o.cls >= 4 ? both(`M${h.w - 14} ${h.wingY - 6} V${h.wingY - 34}`.replace('V', `L${h.w - 14} `), (p) => `<path d="${p}" stroke="${ink}" stroke-width="5" stroke-linecap="round"/><path d="${p}" stroke="${c.trim}" stroke-width="2" stroke-linecap="round"/>`) : ''
  // each class bolts on something you can see from across the room
  const part = (d: string, fill: string) => both(d, (p) => `<path d="${p}" fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`)
  const x = h.w, top = h.top, t = h.tail
  const built = [
    o.cls >= 2 ? part(`M${x - 16} ${t - 26} L${x + 12} ${t + 4} L${x + 8} ${t + 14} L${x - 14} ${t - 4} Z`, c.trim) : '',
    o.cls >= 5 ? part(`M8 ${top + 26} L40 ${top + 50} L42 ${top + 58} L15 ${top + 52} Z`, `url(#${u}wd)`) + part(`M12 ${top + 34} L36 ${top + 52} L36 ${top + 55} L15 ${top + 46} Z`, c.trim) : '',
    o.cls >= 5 ? part(`M${x + 2} ${t - 62} L${x + 10} ${t - 78} L${x + 18} ${t - 62} L${x + 18} ${t - 12} L${x + 2} ${t - 12} Z`, `url(#${u}h)`) + both(`M${x + 10} ${t - 56} L${x + 10} ${t - 24}`, (p) => `<path d="${p}" stroke="${c.glow}" stroke-width="3.4" stroke-linecap="round"/>`) : '',
    o.cls >= 6 ? part(`M20 ${top + 62} L62 ${top + 14} L48 ${top + 66} L30 ${top + 84} Z`, c.trim) + part(`M24 ${top + 66} L52 ${top + 34} L44 ${top + 64} L30 ${top + 78} Z`, `url(#${u}h)`) : '',
  ].join('')
  return `${defs}${o.shieldOn ? shield(o.shield, o.shieldMk, u) : ''}${e.flames}${wings(o.wings, o.wingsMk, o.cls, h, c, u)}${guns}${built}${e.nozzles}${hull}<g clip-path="url(#${u}k)">${skin}${livery}</g>${line}${cockpit(o, h, c, u)}`
}
