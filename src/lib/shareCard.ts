import { novaSvgInner } from '../components/fx/novaArt'

export interface CardData {
  name: string; rank: string; level: number; totalXp: number; streakBest: number; quests: number
  favourite?: string; bosses: number; badges: number; stage: number; skin: string; novaName: string; accent: string; sample?: boolean
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

/** 1080x1350 portrait stats card as a self-contained SVG string (no external fonts or images). */
export function shareCardSvg(d: CardData): string {
  const f = "font-family=\"'Plus Jakarta Sans','Segoe UI',Roboto,sans-serif\""
  const stat = (x: number, y: number, v: string, l: string) =>
    `<g transform="translate(${x} ${y})"><rect width="456" height="168" rx="28" fill="#111527" stroke="rgba(255,255,255,.08)" stroke-width="2"/>` +
    `<text x="32" y="86" ${f} font-size="64" font-weight="800" fill="#ECEEF7">${esc(v)}</text><text x="32" y="132" ${f} font-size="28" fill="#A3A9C2">${esc(l)}</text></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<defs><radialGradient id="g" cx="50%" cy="0%" r="75%"><stop offset="0" stop-color="${d.accent}" stop-opacity=".38"/><stop offset="1" stop-color="#0A0D18" stop-opacity="0"/></radialGradient>
<linearGradient id="bar" x1="0" x2="1"><stop offset="0" stop-color="${d.accent}"/><stop offset="1" stop-color="#19D9A2"/></linearGradient></defs>
<rect width="1080" height="1350" fill="#0A0D18"/><rect width="1080" height="1350" fill="url(#g)"/>
<text x="72" y="116" ${f} font-size="30" font-weight="800" letter-spacing="8" fill="#A3A9C2">LEVEL UP</text>
${d.sample ? `<text x="1008" y="116" text-anchor="end" ${f} font-size="26" font-weight="700" fill="#F5C451">SAMPLE DATA</text>` : ''}
<g transform="translate(610 130) scale(3.6)">${novaSvgInner({ mood: 'proud', stage: d.stage, skin: d.skin, uid: 'sc' })}</g>
<text x="72" y="470" ${f} font-size="30" font-weight="700" letter-spacing="6" fill="#F5C451">${esc(d.rank.toUpperCase())}</text>
<text x="72" y="560" ${f} font-size="92" font-weight="800" fill="#ECEEF7">${esc(d.name.slice(0, 16))}</text>
<g transform="translate(72 610)"><rect width="936" height="22" rx="11" fill="rgba(255,255,255,.08)"/><rect width="936" height="22" rx="11" fill="url(#bar)"/></g>
<text x="72" y="720" ${f} font-size="34" fill="#A3A9C2">Level <tspan font-weight="800" fill="#F5C451" font-size="52">${d.level}</tspan> · ${d.totalXp.toLocaleString('en-GB')} XP · ${esc(d.novaName)} Nova</text>
${stat(72, 780, String(d.streakBest), 'longest streak')}${stat(552, 780, d.quests.toLocaleString('en-GB'), 'quests completed')}
${stat(72, 972, String(d.bosses), 'bosses defeated')}${stat(552, 972, String(d.badges), 'skill badges')}
<text x="72" y="1210" ${f} font-size="30" fill="#A3A9C2">Favourite skill</text>
<text x="72" y="1268" ${f} font-size="48" font-weight="800" fill="#ECEEF7">${esc((d.favourite ?? 'Exploring').slice(0, 24))}</text>
<text x="1008" y="1268" text-anchor="end" ${f} font-size="26" fill="#6E7491">Real-life RPG</text>
</svg>`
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
