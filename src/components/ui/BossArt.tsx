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
  if (key === 'hydra') {
    const head = (x: number, y: number, r: number, d: string, delay: number) => `<g class="boss-head" style="animation-delay:${delay}s"><path d="${d}" fill="none" stroke="${mid}" stroke-width="17" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="3 7" opacity=".6"/>
<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="url(#${uid})" stroke="${c}" stroke-width="3"/><path d="M${x - r * 0.7} ${y - r * 0.6} L${x - r} ${y - r * 1.4} L${x - r * 0.2} ${y - r * 0.75} Z M${x + r * 0.7} ${y - r * 0.6} L${x + r} ${y - r * 1.4} L${x + r * 0.2} ${y - r * 0.75} Z" fill="${c}"/>
<circle cx="${x - r * 0.35}" cy="${y - 1}" r="${r * 0.16}" fill="#fff" class="boss-glow"/><circle cx="${x + r * 0.35}" cy="${y - 1}" r="${r * 0.16}" fill="#fff" class="boss-glow"/><path d="M${x - r * 0.5} ${y + r * 0.35} L${x - r * 0.25} ${y + r * 0.6} L${x} ${y + r * 0.35} L${x + r * 0.25} ${y + r * 0.6} L${x + r * 0.5} ${y + r * 0.35}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linejoin="round"/></g>`
    return `${defs}${shadow}<g class="boss-bob"><path d="M38 146 Q34 104 80 100 Q126 104 122 146 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3.4"/><path d="M58 128 Q80 118 102 128 M54 138 Q80 128 106 138" stroke="${c}" stroke-width="2" fill="none" opacity=".6"/>
${head(32, 58, 19, 'M62 116 Q30 104 34 72', 0.5)}${head(128, 58, 19, 'M98 116 Q130 104 126 72', 1)}${head(80, 36, 24, 'M80 112 Q74 82 80 56', 0)}</g>`
  }
  if (key === 'golem') {
    return `${defs}${shadow}<g class="boss-bob">
<rect x="6" y="70" width="32" height="50" rx="14" fill="url(#${uid})" stroke="${c}" stroke-width="3"/><rect x="122" y="70" width="32" height="50" rx="14" fill="url(#${uid})" stroke="${c}" stroke-width="3"/>
<rect x="40" y="122" width="30" height="26" rx="9" fill="${dark}" stroke="${c}" stroke-width="3"/><rect x="90" y="122" width="30" height="26" rx="9" fill="${dark}" stroke="${c}" stroke-width="3"/>
<path d="M34 72 Q34 52 56 52 H104 Q126 52 126 72 V112 Q126 130 104 130 H56 Q34 130 34 112 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3.4"/>
<path d="M34 92 H126 M66 52 V92 M98 92 V130" stroke="${c}" stroke-width="2" stroke-dasharray="6 5" opacity=".55"/>
<rect x="52" y="16" width="56" height="42" rx="16" fill="${dark}" stroke="${c}" stroke-width="3.4"/><path d="M52 24 L38 8 L62 17 Z M108 24 L122 8 L98 17 Z" fill="${c}"/>
<path d="M62 34 Q68 30 74 35 M98 34 Q92 30 86 35" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="68" cy="40" r="3.6" fill="${c}" class="boss-glow"/><circle cx="92" cy="40" r="3.6" fill="${c}" class="boss-glow"/><path d="M70 50 H90" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
<path d="M80 80 C66 68 58 82 80 100 C102 82 94 68 80 80 Z" fill="${c}" class="boss-glow" opacity=".9"/></g>`
  }
  if (key === 'siren') {
    return `${defs}${shadow}<g class="boss-bob">
<g class="boss-glow" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M18 56 Q8 70 18 84 M8 48 Q-6 70 8 92 M142 56 Q152 70 142 84 M152 48 Q166 70 152 92"/></g>
<path d="M44 40 C22 76 30 124 52 146 C50 118 54 96 60 84 Z M116 40 C138 76 130 124 108 146 C110 118 106 96 100 84 Z" fill="${c}" opacity=".85"/>
<path d="M58 88 Q80 104 102 88 L116 146 Q98 136 80 146 Q62 136 44 146 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M62 112 q9 7 18 0 q9 7 18 0 M58 128 q11 7 22 0 q11 7 22 0" stroke="${c}" stroke-width="2" fill="none" opacity=".7"/>
<path d="M44 46 C44 18 116 18 116 46 V64 C116 92 98 100 80 100 C62 100 44 92 44 64 Z" fill="${dark}" stroke="${c}" stroke-width="3.4"/>
<path d="M42 44 Q56 10 80 14 Q104 10 118 44 Q98 30 80 34 Q62 30 42 44 Z" fill="${c}"/>
<path d="M56 60 Q64 52 72 60 M88 60 Q96 52 104 60" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="80" cy="82" rx="7" ry="9" fill="${c}" class="boss-glow"/><ellipse cx="80" cy="82" rx="3.4" ry="5" fill="#0A0D18"/>
<path d="M124 22 V8 L136 5 V18" stroke="${c}" stroke-width="2.6" fill="none" class="boss-zzz"/><circle cx="121" cy="22" r="3.6" fill="${c}" class="boss-zzz"/><circle cx="133" cy="19" r="3.6" fill="${c}" class="boss-zzz"/></g>`
  }
  if (key === 'moth') {
    return `${defs}<g class="boss-bob">
<g class="boss-wing"><path d="M76 74 C50 14 2 12 2 44 C2 74 36 86 70 88 C36 92 18 112 30 130 C44 146 70 122 78 98 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><circle cx="34" cy="50" r="13" fill="#0A0D18" stroke="${c}" stroke-width="2.6"/><circle cx="34" cy="50" r="5" fill="${c}" class="boss-glow"/><circle cx="46" cy="114" r="7" fill="${c}" opacity=".7"/></g>
<g class="boss-wing2"><path d="M84 74 C110 14 158 12 158 44 C158 74 124 86 90 88 C124 92 142 112 130 130 C116 146 90 122 82 98 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><circle cx="126" cy="50" r="13" fill="#0A0D18" stroke="${c}" stroke-width="2.6"/><circle cx="126" cy="50" r="5" fill="${c}" class="boss-glow"/><circle cx="114" cy="114" r="7" fill="${c}" opacity=".7"/></g>
<path d="M74 54 Q62 34 50 30 M86 54 Q98 34 110 30" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M58 38 l-6 3 M64 44 l-7 3 M102 38 l6 3 M96 44 l7 3" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
<rect x="68" y="52" width="24" height="84" rx="12" fill="${dark}" stroke="${c}" stroke-width="3"/><path d="M69 92 H91 M69 104 H91 M70 116 H90" stroke="${c}" stroke-width="2.4" opacity=".7"/><circle cx="75" cy="66" r="4" fill="#fff" class="boss-glow"/><circle cx="85" cy="66" r="4" fill="#fff" class="boss-glow"/></g>`
  }
  if (key === 'wyrm') {
    return `${defs}${shadow}<g class="boss-bob">
<path d="M26 134 C-2 104 30 82 58 96 C92 112 128 122 132 92 C135 70 112 66 98 72" fill="none" stroke="${c}" stroke-width="31" stroke-linecap="round"/><path d="M26 134 C-2 104 30 82 58 96 C92 112 128 122 132 92 C135 70 112 66 98 72" fill="none" stroke="${mid}" stroke-width="25" stroke-linecap="round"/>
<path d="M26 134 C-2 104 30 82 58 96 C92 112 128 122 132 92" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".8"/>
<path d="M10 100 L-4 88 L16 88 Z M34 82 L32 64 L48 80 Z M112 120 L122 138 L128 116 Z M146 88 L160 78 L148 74 Z" fill="${c}"/>
<path d="M50 24 L30 4 L62 12 Z M104 22 L122 2 L92 11 Z" fill="${c}"/>
<path d="M44 40 Q46 12 78 12 Q110 12 110 42 Q110 60 98 68 L88 84 L78 74 L66 84 L58 68 Q44 60 44 40 Z" fill="url(#${uid})" stroke="${c}" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M54 40 L72 46 L56 50 Z M100 40 L82 46 L98 50 Z" fill="#FFE08A" class="boss-glow"/><circle cx="72" cy="62" r="2.2" fill="${c}"/><circle cx="82" cy="62" r="2.2" fill="${c}"/>
<path class="boss-breath" d="M74 88 Q60 104 66 120 Q74 108 78 116 Q84 104 92 118 Q94 102 82 88 Z" fill="#FFB35C" opacity=".85"/></g>`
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

/** Later phases look angrier: a jagged aura, then cracks of light, then orbiting shards. */
function rage(phase: number, uid: string): { behind: string; front: string } {
  if (phase <= 1) return { behind: '', front: '' }
  const spikes = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; const r = i % 2 ? 70 : 84 + (i % 3) * 3; return `${(80 + Math.cos(a) * r).toFixed(1)},${(82 + Math.sin(a) * r).toFixed(1)}` }).join(' ')
  return {
    behind: `<defs><radialGradient id="${uid}r"><stop offset=".35" stop-color="#FF4D5E" stop-opacity=".5"/><stop offset="1" stop-color="#FF4D5E" stop-opacity="0"/></radialGradient></defs><polygon class="boss-aura" points="${spikes}" fill="url(#${uid}r)"/>`,
    front: phase >= 3 ? `<g class="boss-shards">${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; const x = 80 + Math.cos(a) * 78, y = 82 + Math.sin(a) * 78; return `<path d="M${x.toFixed(1)} ${(y - 7).toFixed(1)} l4 7 l-4 7 l-4 -7 Z" fill="#FF6B7A"/>` }).join('')}</g>` : '',
  }
}

export function BossArt({ art: key, color, size = 120, hit = 0, phase = 1, className = '' }: { art: BossArtKey; color: string; size?: number; hit?: number; phase?: number; className?: string }) {
  const uid = 'b' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const r = rage(phase, uid)
  return (
    <svg
      key={hit} viewBox="0 0 160 160" width={size} height={size} role="img" aria-label={`${key} boss`}
      className={`${hit ? 'boss-hit' : ''} ${className}`} style={{ overflow: 'visible' }}
      dangerouslySetInnerHTML={{ __html: r.behind + art(key, color, uid) + r.front }}
    />
  )
}
