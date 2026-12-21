import { NOVA_PALETTES } from '../../domain/cosmetics'
import type { NovaMood } from '../../store/useUiStore'

export interface NovaOpts { mood: NovaMood; stage: number; skin: string; uid: string }

/** Nova: an original floating companion. Pure string so the same art renders in React and on share cards. */
export function novaSvgInner({ mood, stage, skin, uid }: NovaOpts): string {
  const p = NOVA_PALETTES[skin] ?? NOVA_PALETTES.aurora
  const u = `nv${uid}`
  const happy = mood === 'happy' || mood === 'celebrate'
  let eyes: string
  if (mood === 'sleepy') {
    eyes = `<path d="M43 61 H55 M65 61 H77" stroke="${p.accent2}" stroke-width="3.2" stroke-linecap="round"/><text x="84" y="40" font-size="11" font-weight="700" fill="${p.accent2}" class="nv-zzz">z</text>`
  } else if (happy) {
    eyes = `<path d="M43 62 Q49 51 55 62 M65 62 Q71 51 77 62" stroke="${p.accent2}" stroke-width="3.6" fill="none" stroke-linecap="round"/>` +
      (mood === 'celebrate' ? `<path d="M52 66 Q60 79 68 66 Z" fill="${p.accent2}"/>` : `<path d="M55 67 Q60 72 65 67" stroke="${p.accent2}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`)
  } else {
    eyes = `<g class="nv-blink"><ellipse cx="49" cy="59" rx="4.6" ry="6.6" fill="${p.accent2}"/><ellipse cx="71" cy="59" rx="4.6" ry="6.6" fill="${p.accent2}"/>` +
      `<circle cx="50.6" cy="56.4" r="1.5" fill="#fff" opacity=".9"/><circle cx="72.6" cy="56.4" r="1.5" fill="#fff" opacity=".9"/></g>` +
      (mood === 'proud' ? `<path d="M54 69 Q60 73 66 69" stroke="${p.accent2}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : '')
  }
  const wings = stage >= 3
    ? `<path d="M26 64 L6 48 L12 76 Z" fill="${p.accent}" opacity=".92"/><path d="M94 64 L114 48 L108 76 Z" fill="${p.accent}" opacity=".92"/>` +
      `<path d="M26 64 L12 55 L15 70 Z" fill="${p.accent2}" opacity=".7"/><path d="M94 64 L108 55 L105 70 Z" fill="${p.accent2}" opacity=".7"/>`
    : stage >= 2
      ? `<path d="M26 66 L14 58 L17 74 Z" fill="${p.accent}" opacity=".9"/><path d="M94 66 L106 58 L103 74 Z" fill="${p.accent}" opacity=".9"/>`
      : ''
  const halo = stage >= 4
    ? `<ellipse class="nv-orbit" cx="60" cy="58" rx="54" ry="16" fill="none" stroke="${p.accent2}" stroke-width="1.8" stroke-dasharray="4 7" opacity=".85"/>`
    : ''
  const crown = stage >= 5
    ? `<path d="M42 34 L46 18 L54 28 L60 12 L66 28 L74 18 L78 34 Z" fill="#F5C451" stroke="#FFE08A" stroke-width="1.2" stroke-linejoin="round"/>`
    : ''
  const antenna = stage >= 5
    ? `<circle class="nv-pulse" cx="60" cy="10" r="3.6" fill="${p.accent2}"/>`
    : `<line x1="60" y1="31" x2="60" y2="17" stroke="${p.body2}" stroke-width="3" stroke-linecap="round"/><circle class="nv-pulse" cx="60" cy="14" r="5" fill="${p.accent2}"/>` +
      (stage >= 2 ? `<circle cx="60" cy="14" r="8.5" fill="none" stroke="${p.accent2}" opacity=".5"/>` : '')
  const cheeks = stage >= 2 || happy
    ? `<circle cx="40.5" cy="69" r="3" fill="${p.accent2}" opacity=".65"/><circle cx="79.5" cy="69" r="3" fill="${p.accent2}" opacity=".65"/>` : ''
  const chest = stage >= 3 ? `<rect x="51" y="82" width="18" height="4" rx="2" fill="${p.accent}"/>` : ''
  const sparkles = mood === 'celebrate'
    ? [[14, 26, 7], [104, 22, 6], [98, 92, 5], [18, 90, 5]].map(([x, y, r], i) =>
        `<path class="nv-spark" style="animation-delay:${i * 0.18}s" d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="#F5C451"/>`).join('')
    : ''
  return `<defs>
<linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.body1}"/><stop offset="1" stop-color="${p.body2}"/></linearGradient>
<radialGradient id="${u}g"><stop offset="0" stop-color="${p.accent}" stop-opacity=".6"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="nv-shadow" cx="60" cy="112" rx="21" ry="3.6" fill="#000" opacity=".3"/>
<g class="${mood === 'celebrate' ? 'nv-jump' : 'nv-float'}">
${halo}${wings}
<ellipse cx="60" cy="97" rx="14" ry="7" fill="url(#${u}g)"/><ellipse cx="60" cy="94" rx="6.5" ry="3" fill="${p.accent2}" opacity=".95"/>
${crown}${antenna}
<rect x="24" y="31" width="72" height="62" rx="30" fill="url(#${u}b)" stroke="${p.body2}" stroke-width="1.5"/>
<path d="M36 43 Q46 35 60 35" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>
<rect x="33" y="42" width="54" height="36" rx="18" fill="#0A0D18"/>
<rect x="33" y="42" width="54" height="36" rx="18" fill="none" stroke="${p.accent}" stroke-opacity=".65" stroke-width="1.6"/>
${eyes}${cheeks}${chest}
</g>${sparkles}`
}
