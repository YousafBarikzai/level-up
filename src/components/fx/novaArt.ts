import { NOVA_PALETTES, type NovaPalette } from '../../domain/cosmetics'
import type { NovaColors } from '../../domain/types'
import type { NovaMood } from '../../store/useUiStore'

/** Everything Nova can wear. Keys match the item catalogue. */
export interface NovaLook { skin?: string; custom?: NovaColors | null; form?: string; head?: string; face?: string; neck?: string; back?: string; fx?: string; idle?: string }
export interface NovaOpts extends NovaLook { mood: NovaMood; stage: number; uid: string }

const GOLD = '#F5C451'
const DARK = '#0A0D18'

function paletteOf(o: NovaLook): NovaPalette {
  if (o.skin === 'custom' && o.custom) return { accent: o.custom.accent, accent2: o.custom.accent2, body1: o.custom.body, body2: shade(o.custom.body, 0.72) }
  return NOVA_PALETTES[o.skin ?? 'aurora'] ?? NOVA_PALETTES.aurora
}
export function shade(hex: string, k: number): string {
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
}

// ---------- face ----------
function eyes(mood: NovaMood, p: NovaPalette): string {
  const c = p.accent2
  const open = (rx = 4.6, ry = 6.6) =>
    `<g class="nv-look"><g class="nv-blink"><ellipse cx="49" cy="59" rx="${rx}" ry="${ry}" fill="${c}"/><ellipse cx="71" cy="59" rx="${rx}" ry="${ry}" fill="${c}"/>` +
    `<circle cx="50.6" cy="56.4" r="1.5" fill="#fff" opacity=".9"/><circle cx="72.6" cy="56.4" r="1.5" fill="#fff" opacity=".9"/></g></g>`
  const line = (d: string, w = 3.4) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  const heart = (x: number) => `<path class="nv-beat" d="M${x} 65 C${x - 10} 57 ${x - 6} 49 ${x} 54.5 C${x + 6} 49 ${x + 10} 57 ${x} 65 Z" fill="#FF6B8A"/>`
  switch (mood) {
    case 'sleepy': return line('M43 61 H55 M65 61 H77', 3.2) + `<text x="84" y="40" font-size="11" font-weight="700" fill="${c}" class="nv-zzz">z</text><text x="93" y="29" font-size="8" font-weight="700" fill="${c}" class="nv-zzz" style="animation-delay:.6s">z</text>`
    case 'happy': return line('M43 62 Q49 51 55 62 M65 62 Q71 51 77 62', 3.6) + line('M55 67 Q60 72 65 67', 2.6)
    case 'celebrate': return line('M43 60 Q49 49 55 60 M65 60 Q71 49 77 60', 3.6) + `<path d="M52 65 Q60 79 68 65 Z" fill="${c}"/>`
    case 'proud': return open() + line('M54 69 Q60 73 66 69', 2.4)
    case 'surprised': return open(5.4, 8.2) + `<ellipse cx="60" cy="71.5" rx="2.8" ry="3.6" fill="none" stroke="${c}" stroke-width="2.2"/>`
    case 'love': return heart(49) + heart(71) + line('M55 69 Q60 73 65 69', 2.4)
    case 'wink': return `<ellipse cx="49" cy="59" rx="4.6" ry="6.6" fill="${c}"/><circle cx="50.6" cy="56.4" r="1.5" fill="#fff" opacity=".9"/>` + line('M65 60 Q71 55 77 60') + line('M55 68 Q61 73 66 67', 2.6)
    case 'dizzy': return line('M44.5 54.5 L53.5 63.5 M53.5 54.5 L44.5 63.5 M66.5 54.5 L75.5 63.5 M75.5 54.5 L66.5 63.5', 3) + line('M53 71 Q56.5 67.5 60 71 T67 71', 2.4)
    case 'focused': return open(4.6, 5) + line('M43 50.5 L54 53 M77 50.5 L66 53', 2.6)
    default: return open()
  }
}

// ---------- hands ----------
function hands(mood: NovaMood, p: NovaPalette, u: string): string {
  const pos: Partial<Record<NovaMood, [number, number, number, number]>> = {
    celebrate: [12, 40, 108, 40], happy: [18, 74, 106, 58], love: [48, 90, 72, 90], surprised: [24, 62, 96, 62],
    wink: [18, 84, 107, 50], sleepy: [28, 92, 92, 92], focused: [40, 90, 80, 90], dizzy: [14, 60, 106, 88], proud: [26, 86, 94, 86],
  }
  const [lx, ly, rx, ry] = pos[mood] ?? [17, 83, 103, 83]
  const hand = (x: number, y: number, cls: string) => `<g class="${cls}"><circle cx="${x}" cy="${y}" r="7" fill="url(#${u}b)" stroke="${p.body2}" stroke-width="1.4"/><circle cx="${x - 1.6}" cy="${y - 2}" r="1.8" fill="#fff" opacity=".6"/></g>`
  const wave = mood === 'happy' || mood === 'wink' || mood === 'celebrate'
  return hand(lx, ly, mood === 'celebrate' ? 'nv-wave' : 'nv-hand') + hand(rx, ry, wave ? 'nv-wave' : 'nv-hand nv-hand2')
}

// ---------- companion forms ----------
function formBack(form: string, p: NovaPalette, u: string): string {
  if (form === 'kit') return `<g class="nv-tail"><path d="M82 88 C108 98 120 78 112 58 C109 50 100 52 102 62 C105 76 94 80 80 78 Z" fill="url(#${u}b)" stroke="${p.body2}" stroke-width="1.5"/><path d="M112 58 C109 50 100 52 102 62 C103 67 109 66 113 63 Z" fill="${p.accent}"/></g>`
  if (form === 'drake') return `<g class="nv-tail"><path d="M84 86 C106 96 118 86 114 70" fill="none" stroke="${p.body2}" stroke-width="9" stroke-linecap="round"/><path d="M114 74 L105 62 L121 60 Z" fill="${p.accent}"/></g>`
  if (form === 'sage') return `<path d="M27 56 C12 66 14 88 30 92 Z M93 56 C108 66 106 88 90 92 Z" fill="${p.body2}"/><path d="M24 66 Q18 76 26 86 M96 66 Q102 76 94 86" stroke="${p.accent}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`
  return ''
}
function formFront(form: string, p: NovaPalette, u: string, headless: boolean): string {
  if (form === 'kit') return headless
    ? `<path d="M34 41 L23 13 L52 33 Z M86 41 L97 13 L68 33 Z" fill="url(#${u}b)" stroke="${p.body2}" stroke-width="1.5" stroke-linejoin="round"/><path d="M35 34 L28.5 20 L44 31 Z M85 34 L91.5 20 L76 31 Z" fill="${p.accent}"/>` : `<path d="M28 50 L14 30 L40 36 Z M92 50 L106 30 L80 36 Z" fill="url(#${u}b)" stroke="${p.body2}" stroke-width="1.5" stroke-linejoin="round"/>`
  if (form === 'sage') return headless ? `<path d="M32 42 Q24 26 27 17 Q40 22 50 33 Z M88 42 Q96 26 93 17 Q80 22 70 33 Z" fill="${p.accent}"/>` : ''
  if (form === 'drake') return headless
    ? `<path d="M40 36 Q28 28 30 11 Q41 17 51 32 Z M80 36 Q92 28 90 11 Q79 17 69 32 Z" fill="${p.accent}"/><path d="M54 32 L60 19 L66 32 Z" fill="${p.accent2}"/>` : ''
  return ''
}
function formDetail(form: string, p: NovaPalette): string {
  if (form === 'kit') return `<path d="M56.5 73.5 L63.5 73.5 L60 77.5 Z" fill="${p.accent}"/><path d="M24 70 H14 M25 76 L16 79 M96 70 H106 M95 76 L104 79" stroke="${p.body2}" stroke-width="1.6" stroke-linecap="round"/>`
  if (form === 'sage') return `<circle cx="49" cy="59" r="11.5" fill="none" stroke="${p.accent}" stroke-width="1.8" opacity=".8"/><circle cx="71" cy="59" r="11.5" fill="none" stroke="${p.accent}" stroke-width="1.8" opacity=".8"/><path d="M56 67 L64 67 L60 75 Z" fill="${GOLD}"/><path d="M48 84 q4 4 8 0 q4 4 8 0 q4 4 8 0" stroke="${p.body2}" stroke-width="2" fill="none"/>`
  if (form === 'drake') return `<path d="M46 82 H74 M49 87 H71" stroke="${p.body2}" stroke-width="2.2" stroke-linecap="round"/><circle cx="56.5" cy="75" r="1.2" fill="${p.accent2}"/><circle cx="63.5" cy="75" r="1.2" fill="${p.accent2}"/>`
  return ''
}

// ---------- accessories ----------
const star = (x: number, y: number, r: number, f: string, extra = '') =>
  `<path ${extra} d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.45 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}` }).join(' ')} Z" fill="${f}"/>`

const HEAD: Record<string, (p: NovaPalette) => string> = {
  sprout: () => `<path d="M60 33 Q59 24 60 17" stroke="#4E9A3B" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 19 Q44 19 42 5 Q57 4 60 19 Z" fill="#7CCB4E"/><path d="M60 19 Q75 21 80 9 Q66 4 60 19 Z" fill="#A5E06B"/><path d="M59 18 Q51 14 46 8 M61 18 Q69 15 75 11" stroke="#4E9A3B" stroke-width="1.2" fill="none"/>`,
  beanie: (p) => `<path d="M29 42 Q27 9 60 9 Q93 9 91 42 Z" fill="${p.accent}"/><path d="M42 36 Q42 18 50 11 M60 36 V9 M78 36 Q78 18 70 11" stroke="#000" stroke-opacity=".16" stroke-width="3" fill="none"/><rect x="25" y="33" width="70" height="12" rx="6" fill="${p.accent2}"/><circle cx="60" cy="7" r="7" fill="${p.accent2}"/><circle cx="58" cy="5" r="2" fill="#fff" opacity=".6"/>`,
  headphones: (p) => `<path d="M23 58 Q19 16 60 16 Q101 16 97 58" fill="none" stroke="#2A3154" stroke-width="7" stroke-linecap="round"/><path d="M27 44 Q31 20 60 20" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/><rect x="13" y="47" width="16" height="26" rx="7" fill="${p.accent}"/><rect x="91" y="47" width="16" height="26" rx="7" fill="${p.accent}"/><circle class="nv-pulse" cx="21" cy="60" r="3.5" fill="${p.accent2}"/><circle class="nv-pulse" cx="99" cy="60" r="3.5" fill="${p.accent2}"/>`,
  scholar: () => `<path d="M38 26 V38 Q60 46 82 38 V26 Z" fill="#1B2140"/><polygon points="60,6 104,21 60,36 16,21" fill="#2B3363" stroke="#4A56A0" stroke-width="1.5" stroke-linejoin="round"/><path d="M60 21 L96 24 V38" stroke="${GOLD}" stroke-width="2.2" fill="none"/><path class="nv-flutter" d="M93 37 H99 L101 49 H91 Z" fill="${GOLD}"/>`,
  cadet: (p) => `<path d="M24 54 Q22 18 60 18 Q98 18 96 54 L89 45 Q60 31 31 45 Z" fill="#E9ECFA" stroke="#AEB6D8" stroke-width="1.5"/><path d="M53 19 H67 L69 35 Q60 33 51 35 Z" fill="${p.accent}"/>${star(60, 27, 5.5, '#fff')}`,
  aegis: (p) => `<path class="nv-flutter" d="M60 20 Q60 -6 86 -4 Q78 4 80 12 Q70 8 66 22 Z" fill="${p.accent}"/><path d="M23 58 Q20 16 60 16 Q100 16 97 58 L88 46 Q60 33 32 46 Z" fill="#C9A646"/><path d="M29 44 Q33 21 60 21" stroke="#FFF2C2" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><path d="M56 16 H64 L66 38 H54 Z" fill="#F7DE8D"/><circle cx="60" cy="27" r="3.4" fill="${p.accent2}"/>`,
  stargazer: (p) => `<circle cx="60" cy="57" r="49" fill="#BFE3FF" fill-opacity=".1" stroke="#CFE9FF" stroke-opacity=".75" stroke-width="2.4"/><path d="M26 33 Q36 17 54 14" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none" opacity=".7"/><path d="M21 46 Q19 51 19 56" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/><rect x="34" y="95" width="52" height="10" rx="5" fill="#2A3154" stroke="${p.accent}" stroke-width="1.5"/><circle class="nv-pulse" cx="60" cy="100" r="2.4" fill="${p.accent2}"/>`,
  horns: () => `<path d="M34 41 Q10 36 13 8 Q22 24 47 32 Z M86 41 Q110 36 107 8 Q98 24 73 32 Z" fill="#8C6B3F" stroke="#C79A57" stroke-width="1.5"/><path d="M19 23 L26 22 M24 31 L31 28 M101 23 L94 22 M96 31 L89 28" stroke="#5E4526" stroke-width="2" stroke-linecap="round"/>`,
  frost: () => `<path d="M34 37 L30 13 L43 25 L48 4 L60 21 L72 4 L77 25 L90 13 L86 37 Q60 28 34 37 Z" fill="#BFEAFF" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M48 4 L52 27 M72 4 L68 27 M60 21 V31" stroke="#6CB8E8" stroke-width="1.5" opacity=".7"/>${star(60, 1, 4, '#fff', 'class="nv-spark"')}`,
  dawn: () => `<g class="nv-pulse">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i * Math.PI) / 8; return `<path d="M${(60 + Math.cos(a) * 36).toFixed(1)} ${(36 + Math.sin(a) * 26).toFixed(1)} L${(60 + Math.cos(a) * 49).toFixed(1)} ${(36 + Math.sin(a) * 38).toFixed(1)}" stroke="#FFE59A" stroke-width="3" stroke-linecap="round"/>` }).join('')}</g><path d="M33 39 L31 15 L46 27 L60 7 L74 27 L89 15 L87 39 Q60 29 33 39 Z" fill="${GOLD}" stroke="#FFF0B8" stroke-width="1.6" stroke-linejoin="round"/><circle cx="60" cy="25" r="4.2" fill="#FF6B6B"/><circle cx="43" cy="31" r="2.4" fill="#fff"/><circle cx="77" cy="31" r="2.4" fill="#fff"/>`,
}
const FACE: Record<string, (p: NovaPalette) => string> = {
  goggles: () => `<path d="M25 56 H36 M84 56 H95" stroke="#6B4A2B" stroke-width="7"/><g fill="#8AD6E6" fill-opacity=".22" stroke="#B9854A" stroke-width="4"><circle cx="48" cy="59" r="13"/><circle cx="72" cy="59" r="13"/></g><path d="M41 52 Q44 49 48 49 M65 52 Q68 49 72 49" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`,
  neon: (p) => `<rect x="28" y="49" width="64" height="20" rx="10" fill="${p.accent}" fill-opacity=".38" stroke="${p.accent2}" stroke-width="2.4"/><path class="nv-scan" d="M34 53 V65" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
  gold: () => `<rect x="31" y="40" width="58" height="40" rx="20" fill="none" stroke="${GOLD}" stroke-width="4.5"/><path d="M31 54 L18 45 L24 60 L17 66 L31 67 Z M89 54 L102 45 L96 60 L103 66 L89 67 Z" fill="${GOLD}"/><path d="M40 44 Q48 41 58 41" stroke="#FFF2C2" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  monocle: () => `<circle cx="71" cy="59" r="11.5" fill="#fff" fill-opacity=".1" stroke="${GOLD}" stroke-width="2.8"/><path d="M81 65 Q92 74 88 90" stroke="${GOLD}" stroke-width="1.6" fill="none" stroke-dasharray="2.5 2.5"/><path d="M65 53 Q68 50 71 50" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`,
  shades: () => `<path d="M27 52 H93" stroke="#10131F" stroke-width="4"/><path d="M34 51 H58 Q58 70 46 70 Q34 69 34 51 Z M62 51 H86 Q86 69 74 70 Q62 70 62 51 Z" fill="#151A30" stroke="#5A6390" stroke-width="1.5"/><path d="M38 55 L46 55 M66 55 L74 55" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>`,
}
const scarf = (a: string, b: string) => `<path class="nv-flutter" d="M80 88 Q92 92 90 110 L78 108 Q81 98 74 92 Z" fill="${b}"/><path d="M27 82 Q60 100 93 82 L91 92 Q60 109 29 92 Z" fill="${a}"/><path d="M42 91 L41 98 M54 95 L53 101 M67 95 L68 101 M79 91 L80 97" stroke="${b}" stroke-width="3" opacity=".85"/>`
const NECK: Record<string, (p: NovaPalette) => string> = {
  scarf: () => scarf('#E8503A', '#FFB35C'),
  aurora: () => scarf('#7C5CFF', '#19D9A2'),
  bow: (p) => `<path d="M60 91 L43 82 V100 Z M60 91 L77 82 V100 Z" fill="${p.accent}" stroke="#fff" stroke-opacity=".3" stroke-linejoin="round"/><circle cx="60" cy="91" r="4.5" fill="${p.accent2}"/>`,
  medal: () => `<path d="M46 84 L60 97 L74 84" stroke="#4C6FFF" stroke-width="5" fill="none"/><circle cx="60" cy="101" r="8.5" fill="${GOLD}" stroke="#FFF0B8" stroke-width="1.6"/><text x="60" y="105" font-size="10.5" font-weight="800" text-anchor="middle" fill="#7A5310" font-family="Chakra Petch, sans-serif">10</text>`,
  badge: () => `<g class="nv-spark-slow">${star(40, 87, 9, GOLD)}${star(40, 87, 4.5, '#FFF6D8')}</g>`,
}
const mirror = (s: string) => `${s}<g transform="translate(120 0) scale(-1 1)">${s}</g>`
const BACK: Record<string, (p: NovaPalette) => string> = {
  feather: () => `<g class="nv-flap">${mirror(`<path d="M30 72 C10 70 -8 52 -12 28 C2 34 8 38 12 42 C8 32 8 26 9 20 C22 32 32 48 34 62 Z" fill="#F5F7FF"/><path d="M28 70 C14 64 2 52 -4 38 M30 65 C20 56 15 48 13 40" stroke="#B9C3E8" stroke-width="2" fill="none" stroke-linecap="round"/>`)}</g>`,
  cape: (p) => `<path class="nv-flutter" d="M32 74 Q10 104 20 118 Q34 111 44 119 Q60 110 76 119 Q86 111 100 118 Q110 104 88 74 Z" fill="${p.accent}"/><path d="M40 84 Q32 102 34 112 M80 84 Q88 102 86 112" stroke="#000" stroke-opacity=".18" stroke-width="3" fill="none"/>`,
  jetpack: () => `${mirror(`<path class="nv-flame" d="M8 96 Q12 116 17 96 Z" fill="#FFB35C"/><rect x="4" y="54" width="17" height="42" rx="8" fill="#5B6785" stroke="#8FA3C8" stroke-width="1.5"/><path d="M4 68 H21" stroke="#F5C451" stroke-width="3"/><path d="M8 60 V64" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>`)}`,
  dragon: () => `<g class="nv-flap">${mirror(`<path d="M32 74 L-14 26 L-10 52 L-22 60 L-6 68 L-12 84 L8 80 L12 94 Z" fill="#8E2F2A" stroke="#FF8A4C" stroke-width="2" stroke-linejoin="round"/><path d="M30 74 L-10 52 M30 76 L-6 68 M30 80 L8 80" stroke="#FF8A4C" stroke-width="1.6" opacity=".7"/>`)}</g>`,
  crystal: () => `<g class="nv-flap">${mirror(`<polygon points="28,62 -8,18 14,60" fill="#8FD9FF" opacity=".92"/><polygon points="26,70 -18,52 14,74" fill="#5BB4FF" opacity=".88"/><polygon points="28,78 -6,86 18,86" fill="#B7A2FF" opacity=".9"/><path d="M28 62 L2 32 M26 70 L-6 58" stroke="#fff" stroke-width="1.5" opacity=".7"/>`)}</g>`,
}
const FXS: Record<string, (p: NovaPalette) => string> = {
  fireflies: () => [[4, 34], [112, 22], [118, 74], [-2, 82], [92, 8], [24, 10]].map(([x, y], i) => `<circle class="nv-drift" style="animation-delay:${-i * 0.7}s" cx="${x}" cy="${y}" r="2.6" fill="#FFE98A"/><circle class="nv-drift" style="animation-delay:${-i * 0.7}s" cx="${x}" cy="${y}" r="6" fill="#FFE98A" fill-opacity=".22"/>`).join(''),
  snow: () => Array.from({ length: 9 }, (_, i) => `<circle class="nv-fall" style="animation-delay:${-i * 0.55}s" cx="${2 + i * 14.5}" cy="${(i * 37) % 40}" r="${1.6 + (i % 3) * 0.7}" fill="#fff"/>`).join(''),
  bubbles: () => Array.from({ length: 7 }, (_, i) => `<circle class="nv-rise" style="animation-delay:${-i * 0.7}s" cx="${4 + ((i * 41) % 112)}" cy="104" r="${3 + (i % 3) * 1.5}" fill="#9BE7FF" fill-opacity=".14" stroke="#BFF0FF" stroke-width="1.2"/>`).join(''),
  moons: (p) => `<ellipse cx="60" cy="62" rx="60" ry="17" fill="none" stroke="${p.accent2}" stroke-width="1.2" stroke-dasharray="2 6" opacity=".5"/><g class="nv-orbiter"><circle cx="0" cy="62" r="6.5" fill="#E9ECFA"/><circle cx="-2" cy="60" r="1.8" fill="#B3BBDD"/></g><g class="nv-orbiter" style="animation-delay:-3.5s"><circle cx="0" cy="62" r="4.5" fill="${p.accent}"/></g>`,
  runes: () => `<g class="nv-ringspin">${['M-4 -5 L0 5 L4 -5', 'M0 -5 V5 M-4 -1 L0 -5 L4 -1', 'M-4 -4 H4 L-4 4 H4', 'M-4 0 L0 -5 L4 0 L0 5 Z', 'M-3 -5 V5 M-3 0 L4 -5 M-3 0 L4 5', 'M-4 -5 L4 5 M4 -5 L-4 5'].map((d, i) => { const a = (i / 6) * Math.PI * 2; return `<path transform="translate(${(60 + Math.cos(a) * 60).toFixed(1)} ${(60 + Math.sin(a) * 60).toFixed(1)})" d="${d}" stroke="#7DF0DC" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` }).join('')}</g>`,
  embers: () => Array.from({ length: 9 }, (_, i) => `<circle class="nv-rise" style="animation-delay:${-i * 0.45}s;animation-duration:${2.2 + (i % 4) * 0.4}s" cx="${8 + ((i * 53) % 106)}" cy="104" r="${1.8 + (i % 3)}" fill="${i % 2 ? '#FF8A4C' : '#FFD36B'}"/>`).join(''),
}

const IDLE: Record<string, string> = { float: 'nv-float', bounce: 'nv-bounce', sway: 'nv-sway', spin: 'nv-spinidle' }

/** Nova: an original floating companion. Pure string so the same art renders in React and on share cards. */
export function novaSvgInner(o: NovaOpts): string {
  const { mood, stage, uid } = o
  const form = o.form || 'nova'
  const p = paletteOf(o)
  const u = `nv${uid}`
  const headItem = o.head ? HEAD[o.head]?.(p) ?? '' : ''
  const backItem = o.back ? BACK[o.back]?.(p) ?? '' : ''
  const happy = mood === 'happy' || mood === 'celebrate' || mood === 'love'
  // evolution: fins grow, then a halo, then a crown. Worn items take the place of the natural ones.
  const wings = backItem || (stage >= 3
    ? `<path d="M26 64 L6 48 L12 76 Z" fill="${p.accent}" opacity=".92"/><path d="M94 64 L114 48 L108 76 Z" fill="${p.accent}" opacity=".92"/><path d="M26 64 L12 55 L15 70 Z" fill="${p.accent2}" opacity=".7"/><path d="M94 64 L108 55 L105 70 Z" fill="${p.accent2}" opacity=".7"/>`
    : stage >= 2 ? `<path d="M26 66 L14 58 L17 74 Z" fill="${p.accent}" opacity=".9"/><path d="M94 66 L106 58 L103 74 Z" fill="${p.accent}" opacity=".9"/>` : '')
  const halo = stage >= 4 ? `<ellipse class="nv-orbit" cx="60" cy="60" rx="56" ry="16" fill="none" stroke="${p.accent2}" stroke-width="1.8" stroke-dasharray="4 7" opacity=".85"/>` : ''
  const natural = headItem ? '' : stage >= 5
    ? `<path d="M42 34 L46 18 L54 28 L60 12 L66 28 L74 18 L78 34 Z" fill="${GOLD}" stroke="#FFE08A" stroke-width="1.2" stroke-linejoin="round"/><circle class="nv-pulse" cx="60" cy="8" r="3.6" fill="${p.accent2}"/>`
    : form !== 'nova' ? ''
      : `<line x1="60" y1="31" x2="60" y2="17" stroke="${p.body2}" stroke-width="3" stroke-linecap="round"/><circle class="nv-pulse" cx="60" cy="14" r="5" fill="${p.accent2}"/>` + (stage >= 2 ? `<circle cx="60" cy="14" r="8.5" fill="none" stroke="${p.accent2}" opacity=".5"/>` : '')
  const cheeks = stage >= 2 || happy ? `<circle cx="40.5" cy="70" r="3" fill="${p.accent2}" opacity=".55"/><circle cx="79.5" cy="70" r="3" fill="${p.accent2}" opacity=".55"/>` : ''
  const chest = stage >= 3 && form === 'nova' && !o.neck ? `<rect x="51" y="82" width="18" height="4" rx="2" fill="${p.accent}"/>` : ''
  const sparkles = mood === 'celebrate' ? [[10, 20, 7], [110, 18, 6], [106, 96, 5], [12, 98, 5]].map(([x, y, r], i) => star(x, y, r, GOLD, `class="nv-spark" style="animation-delay:${i * 0.18}s"`)).join('') : ''
  const stars = mood === 'dizzy' ? `<g class="nv-ringspin" style="transform-origin:60px 24px;animation-duration:1.6s">${star(38, 24, 5, GOLD)}${star(82, 24, 5, GOLD)}${star(60, 14, 4, GOLD)}</g>` : ''
  const motion = mood === 'celebrate' ? 'nv-jump' : mood === 'dizzy' ? 'nv-sway' : mood === 'sleepy' ? 'nv-breathe' : IDLE[o.idle || 'float'] ?? 'nv-float'
  return `<defs>
<linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.body1}"/><stop offset="1" stop-color="${p.body2}"/></linearGradient>
<radialGradient id="${u}g"><stop offset="0" stop-color="${p.accent}" stop-opacity=".6"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="nv-shadow" cx="60" cy="116" rx="23" ry="3.6" fill="#000" opacity=".3"/>
<g class="${motion}">
${halo}${wings}${formBack(form, p, u)}
<ellipse cx="60" cy="98" rx="15" ry="8" fill="url(#${u}g)"/><ellipse class="nv-flame" cx="60" cy="95" rx="6.5" ry="3.5" fill="${p.accent2}" opacity=".95"/>
${formFront(form, p, u, !headItem)}${natural}
<rect x="24" y="31" width="72" height="62" rx="30" fill="url(#${u}b)" stroke="${p.body2}" stroke-width="1.5"/>
<path d="M36 43 Q46 35 60 35" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M32 78 Q46 92 66 91" stroke="#000" stroke-opacity=".07" stroke-width="5" fill="none" stroke-linecap="round"/>
<rect x="33" y="42" width="54" height="37" rx="18.5" fill="${DARK}"/>
<rect x="33" y="42" width="54" height="37" rx="18.5" fill="none" stroke="${p.accent}" stroke-opacity=".65" stroke-width="1.6"/>
<path d="M41 47.5 Q48 44.5 56 44.5" stroke="#fff" stroke-opacity=".22" stroke-width="2" fill="none" stroke-linecap="round"/>
${eyes(mood, p)}${cheeks}${chest}${formDetail(form, p)}
${o.face ? FACE[o.face]?.(p) ?? '' : ''}${o.neck ? NECK[o.neck]?.(p) ?? '' : ''}${headItem}
${hands(mood, p, u)}
</g>${sparkles}${stars}${o.fx ? FXS[o.fx]?.(p) ?? '' : ''}`
}
