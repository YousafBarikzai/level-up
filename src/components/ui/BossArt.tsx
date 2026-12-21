import { useId } from 'react'
import type { BossArtKey } from '../../domain/types'

const mix = (hex: string, into: string, amt: number) => {
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const b = [1, 3, 5].map((i) => parseInt(into.slice(i, i + 2), 16))
  return '#' + a.map((v, i) => Math.round(v * (1 - amt) + b[i] * amt).toString(16).padStart(2, '0')).join('')
}

function art(key: BossArtKey, c: string, uid: string): string {
  const dark = mix(c, '#0B0F1E', 0.78)
  const mid = mix(c, '#0B0F1E', 0.6)
  const defs = `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`
  const shadow = `<ellipse cx="80" cy="150" rx="40" ry="5" fill="#000" opacity=".32"/>`
  if (key === 'titan') {
    return `${defs}${shadow}<g class="boss-bob">
<polygon points="18,84 40,74 50,94 34,112 14,102" fill="url(#${uid})" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
<polygon points="142,84 120,74 110,94 126,112 146,102" fill="url(#${uid})" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
<path d="M46 72 L114 72 L128 132 L32 132 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
<path d="M80 80 V126 M60 98 H100 M68 112 H92" stroke="${c}" stroke-width="2.4" opacity=".75" stroke-linecap="round"/>
<polygon points="80,16 110,33 110,64 80,80 50,64 50,33" fill="${dark}" stroke="${c}" stroke-width="3.4" stroke-linejoin="round"/>
<rect x="60" y="43" width="15" height="7" rx="2.5" fill="${c}" class="boss-glow"/><rect x="85" y="43" width="15" height="7" rx="2.5" fill="${c}" class="boss-glow"/>
<path d="M80 16 L75 30 L83 40 L78 52" stroke="${c}" stroke-width="2" fill="none" opacity=".8"/></g>`
  }
  if (key === 'sloth') {
    return `${defs}${shadow}<g class="boss-bob">
<path d="M28 124 C20 62 48 24 80 24 C112 24 140 62 132 124 C122 132 112 120 102 132 C92 120 68 120 58 132 C48 120 38 132 28 124 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3.4" stroke-linejoin="round"/>
<circle cx="80" cy="94" r="24" fill="#0A0D18" stroke="${c}" stroke-width="3"/>
<path d="M80 74 V78 M80 110 V114 M60 94 H64 M96 94 H100" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>
<line class="boss-hand" x1="80" y1="94" x2="80" y2="80" stroke="${c}" stroke-width="3" stroke-linecap="round"/><line x1="80" y1="94" x2="92" y2="100" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="62" cy="58" rx="9" ry="8" fill="#ECEEF7"/><ellipse cx="98" cy="58" rx="9" ry="8" fill="#ECEEF7"/>
<circle cx="62" cy="62" r="3.4" fill="#0A0D18"/><circle cx="98" cy="62" r="3.4" fill="#0A0D18"/>
<path d="M51 55 H73 M87 55 H109" stroke="${dark}" stroke-width="9" stroke-linecap="butt"/><path d="M51 56 H73 M87 56 H109" stroke="${c}" stroke-width="2.4"/>
<text x="112" y="30" font-size="16" font-weight="800" fill="${c}" class="boss-zzz">Z</text><text x="124" y="18" font-size="11" font-weight="800" fill="${c}" class="boss-zzz" style="animation-delay:.5s">z</text></g>`
  }
  if (key === 'guardian') {
    return `${defs}${shadow}<g class="boss-bob">
<path d="M62 30 Q54 6 70 -2 Q68 16 80 14 Q92 16 90 -2 Q106 6 98 30 Z" fill="${c}" class="boss-glow" transform="translate(0 12)"/>
<path d="M30 70 L10 58 L22 88 Z M130 70 L150 58 L138 88 Z" fill="${c}" opacity=".85"/>
<path d="M80 26 L128 42 V88 C128 116 106 134 80 146 C54 134 32 116 32 88 V42 Z" fill="url(#${uid})" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>
<path d="M80 40 L116 52 V86 C116 106 100 120 80 130 C60 120 44 106 44 86 V52 Z" fill="none" stroke="${c}" stroke-width="2" opacity=".5"/>
<path d="M48 88 Q80 62 112 88 Q80 114 48 88 Z" fill="#0A0D18" stroke="${c}" stroke-width="3"/>
<circle cx="80" cy="88" r="11" fill="${c}" class="boss-glow"/><rect x="78.4" y="77" width="3.2" height="22" rx="1.6" fill="#0A0D18"/></g>`
  }
  const shade = (elite: boolean) => `${defs}${shadow}<g class="boss-bob">
${elite ? `<path d="M34 90 L4 60 L16 108 Z M126 90 L156 60 L144 108 Z" fill="${c}" opacity=".8"/><ellipse class="boss-orbit" cx="80" cy="92" rx="70" ry="18" fill="none" stroke="${c}" stroke-width="1.8" stroke-dasharray="4 7" opacity=".8"/>` : ''}
<path d="M44 52 Q28 26 52 14 Q50 34 64 44 Z" fill="${c}"/><path d="M116 52 Q132 26 108 14 Q110 34 96 44 Z" fill="${c}"/>
${elite ? `<path d="M62 34 L66 18 L74 28 L80 12 L86 28 L94 18 L98 34 Z" fill="#F5C451" stroke="#FFE08A" stroke-width="1.2" stroke-linejoin="round"/>` : ''}
<circle cx="80" cy="90" r="46" fill="url(#${uid})" stroke="${c}" stroke-width="3.6"/>
<ellipse cx="80" cy="86" rx="28" ry="15" fill="#0A0D18"/><ellipse cx="80" cy="86" rx="10" ry="15" fill="${c}" class="boss-glow"/><rect x="78.4" y="73" width="3.2" height="26" rx="1.6" fill="#0A0D18"/>
<path d="M58 116 L66 108 L74 116 L82 108 L90 116 L98 108 L104 116" stroke="${c}" stroke-width="2.8" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>
<path d="M44 128 Q40 142 50 146 M80 134 Q78 148 86 150 M116 128 Q122 142 112 146" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></g>`
  return shade(key === 'elite')
}

export function BossArt({ art: key, color, size = 120, hit = 0, className = '' }: { art: BossArtKey; color: string; size?: number; hit?: number; className?: string }) {
  const uid = 'b' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg
      key={hit} viewBox="0 0 160 160" width={size} height={size} role="img" aria-label={`${key} boss`}
      className={`${hit ? 'boss-hit' : ''} ${className}`} style={{ overflow: 'visible' }}
      dangerouslySetInnerHTML={{ __html: art(key, color, uid) }}
    />
  )
}
