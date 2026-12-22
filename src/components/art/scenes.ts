/**
 * Painted region backdrops as layered SVG strings (400 x 300, cropped with "slice").
 * Each layer is its own <g class="sc-N"> so it can drift for parallax. Original artwork, drawn in code.
 */
export type SceneKey = 'midnight' | 'nebula' | 'camp' | 'woods' | 'scholars' | 'ridge' | 'harbour' | 'city' | 'still' | 'summit' | 'dawn' | 'bloom' | 'relay' | 'veil' | 'cradle'

interface Pal { sky: [string, string, string]; far: string; mid: string; near: string; ground: string; light: string }
const P: Record<Exclude<SceneKey, 'dawn'>, Pal> = {
  midnight: { sky: ['#0B1030', '#1B1C4E', '#3A2C74'], far: '#2A2A66', mid: '#1C1E4C', near: '#12143A', ground: '#0B0D26', light: '#A996FF' },
  nebula: { sky: ['#0A0820', '#2A1250', '#0E3A5C'], far: '#241B52', mid: '#17143C', near: '#100E2C', ground: '#0A091E', light: '#E56BFF' },
  camp: { sky: ['#141233', '#3B2350', '#8C4A4A'], far: '#4A2F57', mid: '#2F2145', near: '#1E1733', ground: '#130F24', light: '#FFC46B' },
  woods: { sky: ['#071C28', '#0E3B3F', '#2C6E5A'], far: '#1C5450', mid: '#0F3A3B', near: '#0A2A2D', ground: '#061A1D', light: '#8CF0C0' },
  scholars: { sky: ['#10143C', '#2A3478', '#7B6BC0'], far: '#434A94', mid: '#2B3170', near: '#1B1F50', ground: '#101334', light: '#C9D0FF' },
  ridge: { sky: ['#1E1024', '#5A2430', '#D9703F'], far: '#7C3B3F', mid: '#4F2632', near: '#331A28', ground: '#1D101A', light: '#FFB27A' },
  harbour: { sky: ['#08202E', '#0F5062', '#4FB3A6'], far: '#1F6D77', mid: '#11505C', near: '#0B3641', ground: '#062029', light: '#C6FFF0' },
  city: { sky: ['#170F33', '#46226A', '#B4579A'], far: '#5C347E', mid: '#3A2260', near: '#261746', ground: '#160D2C', light: '#FFC3EC' },
  still: { sky: ['#0A1838', '#1F4A80', '#86B9E0'], far: '#3E6FA3', mid: '#24517F', near: '#16375C', ground: '#0B1F38', light: '#EAF6FF' },
  bloom: { sky: ['#1C0B33', '#6B2466', '#F08AA8'], far: '#8E3B78', mid: '#5E2459', near: '#3E1743', ground: '#240D2C', light: '#FFD0DE' },
  relay: { sky: ['#050A1C', '#0C1E44', '#1C4474'], far: '#16305C', mid: '#0F2347', near: '#0A1834', ground: '#060F22', light: '#7DF0FF' },
  veil: { sky: ['#06030F', '#24124F', '#5B34A8'], far: '#341E6C', mid: '#20124A', near: '#150B34', ground: '#0B0620', light: '#CDB4FF' },
  cradle: { sky: ['#04141C', '#0C4A4E', '#6FE0C2'], far: '#1B6E6A', mid: '#0F4C50', near: '#0A3438', ground: '#052024', light: '#E6FFF6' },
  summit: { sky: ['#2A1F55', '#B25C6A', '#FFD08A'], far: '#8C5A7C', mid: '#5A3D68', near: '#3A2A54', ground: '#211A3A', light: '#FFF1C4' },
}

/** deterministic noise so art never jumps between renders */
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

function range(base: number, amp: number, step: number, seed: number, sharp = true): string {
  const r = rng(seed); let d = `M-40 300 L-40 ${base}`
  for (let x = -40; x <= 440; x += step) {
    const y = base - r() * amp
    d += sharp ? ` L${x.toFixed(0)} ${y.toFixed(0)}` : ` Q${(x - step / 2).toFixed(0)} ${(y - amp * 0.25).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`
  }
  return d + ' L440 300 Z'
}
const stars = (n: number, seed: number, maxY: number, c = '#fff') => {
  const r = rng(seed)
  return Array.from({ length: n }, (_, i) => `<circle${i % 6 === 0 ? ` class="sc-twinkle" style="animation-delay:${(r() * 4).toFixed(1)}s"` : ''} cx="${(r() * 400).toFixed(0)}" cy="${(r() * maxY).toFixed(0)}" r="${(0.5 + r() * 1.1).toFixed(1)}" fill="${c}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`).join('')
}
const pine = (x: number, y: number, h: number, f: string) => `<path d="M${x} ${y - h} L${x + h * 0.27} ${y - h * 0.48} H${x + h * 0.14} L${x + h * 0.36} ${y} H${x - h * 0.36} L${x - h * 0.14} ${y - h * 0.48} H${x - h * 0.27} Z" fill="${f}"/>`
const orb = (x: number, y: number, r: number, c: string, halo = 3) => `<circle cx="${x}" cy="${y}" r="${r * halo}" fill="${c}" opacity=".1"/><circle cx="${x}" cy="${y}" r="${r * halo * 0.6}" fill="${c}" opacity=".16"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const lantern = (x: number, y: number, c: string, i = 0) => `<g class="sc-lamp" style="animation-delay:${i * 0.7}s"><circle cx="${x}" cy="${y}" r="13" fill="${c}" opacity=".16"/><rect x="${x - 3.5}" y="${y - 5}" width="7" height="10" rx="2.5" fill="${c}"/></g>`

const PROPS: Record<Exclude<SceneKey, 'dawn'>, (p: Pal) => { sky?: string; far?: string; mid?: string; near?: string }> = {
  midnight: (p) => ({ sky: orb(312, 62, 20, '#E9E4FF', 2.6) + `<circle cx="305" cy="57" r="17" fill="${p.sky[0]}" opacity=".18"/>`, mid: [30, 74, 118, 290, 336, 380].map((x, i) => pine(x, 226 + (i % 2) * 6, 34 + (i % 3) * 8, p.mid)).join('') }),
  nebula: () => ({ sky: `<defs><radialGradient id="nebA"><stop offset="0" stop-color="#E56BFF" stop-opacity=".5"/><stop offset="1" stop-color="#E56BFF" stop-opacity="0"/></radialGradient><radialGradient id="nebB"><stop offset="0" stop-color="#22CDC0" stop-opacity=".45"/><stop offset="1" stop-color="#22CDC0" stop-opacity="0"/></radialGradient></defs><ellipse cx="280" cy="84" rx="230" ry="80" fill="url(#nebA)" transform="rotate(-18 280 84)"/><ellipse cx="150" cy="130" rx="220" ry="60" fill="url(#nebB)" transform="rotate(-14 150 130)"/><g transform="translate(92 74) rotate(-16)"><circle r="24" fill="#6D7CFF"/><path d="M-22 -8 Q0 -2 23 -8" stroke="#A9B4FF" stroke-width="4" fill="none" opacity=".6"/><ellipse rx="42" ry="9" fill="none" stroke="#F5C451" stroke-width="3" opacity=".85"/></g>` }),
  camp: (p) => ({ sky: orb(80, 58, 15, '#FFE9C9', 2.4),
    mid: pine(40, 236, 64, p.near) + pine(82, 240, 46, p.near) + pine(356, 238, 70, p.near) + pine(318, 240, 44, p.near),
    near: `<g transform="translate(250 246)"><path d="M0 -58 L46 4 H-46 Z" fill="#E08B4A"/><path d="M0 -58 L46 4 H16 Z" fill="#B9653A"/><path d="M0 -40 L13 4 H-13 Z" fill="#FFE0A0"/><path d="M-3 -62 L0 -58 L3 -62" stroke="#FFE0A0" stroke-width="2" fill="none"/></g><g transform="translate(146 250)"><ellipse rx="40" ry="8" fill="${p.light}" opacity=".2"/><path class="sc-fire" d="M-11 0 Q-15 -17 -2 -30 Q0 -18 7 -21 Q15 -9 10 0 Z" fill="#FF8A4C"/><path class="sc-fire" d="M-5 0 Q-7 -9 1 -17 Q7 -7 4 0 Z" fill="#FFE08A"/><path d="M-16 2 L16 -3 M-16 -3 L16 2" stroke="#5B3A2A" stroke-width="5" stroke-linecap="round"/></g><path d="M20 176 Q120 214 204 188 Q300 214 392 168" stroke="${p.near}" stroke-width="2" fill="none"/>${[[58, 193], [112, 204], [168, 200], [262, 205], [320, 200], [364, 184]].map(([x, y], i) => lantern(x, y, p.light, i)).join('')}` }),
  woods: (p) => ({ sky: `<path d="M150 0 L70 300 M236 0 L196 300 M320 0 L326 300" stroke="${p.light}" stroke-width="26" opacity=".055"/>`,
    far: Array.from({ length: 12 }, (_, i) => pine(i * 36, 214, 66 + ((i * 37) % 30), p.far)).join(''),
    mid: Array.from({ length: 8 }, (_, i) => pine(i * 58 - 6, 246, 96 + ((i * 53) % 38), p.mid)).join(''),
    near: `<path d="M-60 300 V60 Q14 90 18 140 Q26 220 40 300 Z M460 300 V40 Q384 90 382 150 Q376 230 358 300 Z" fill="${p.ground}"/>${[[74, 246, 1], [96, 254, 0.7], [312, 250, 0.9]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-4" y="-14" width="8" height="16" rx="4" fill="#D8F5E4"/><path d="M-17 -13 Q0 -34 17 -13 Z" fill="#3CE0B0"/><circle cx="-5" cy="-19" r="2.4" fill="#fff" opacity=".8"/><circle cx="6" cy="-17" r="1.8" fill="#fff" opacity=".8"/></g>`).join('')}${[[60, 160], [150, 190], [230, 150], [300, 196], [350, 130]].map(([x, y], i) => `<circle class="sc-fly" style="animation-delay:${-i * 1.3}s" cx="${x}" cy="${y}" r="2.4" fill="#E8FF9A"/>`).join('')}` }),
  scholars: (p) => ({ sky: orb(66, 62, 16, '#F3EEFF', 2.4),
    far: [[40, 70, 34], [92, 96, 26], [330, 84, 32], [372, 60, 26]].map(([x, h, w]) => `<path d="M${x - w / 2} 240 V${240 - h - 40} L${x} ${240 - h - 74} L${x + w / 2} ${240 - h - 40} V240 Z" fill="${p.far}"/>`).join(''),
    mid: `<g transform="translate(206 246)"><path d="M-34 0 V-116 H34 V0 Z" fill="${p.mid}"/><path d="M-42 -116 L0 -168 L42 -116 Z" fill="${p.near}"/><path d="M-62 0 V-66 H-34 V0 Z M34 0 V-84 H62 V0 Z" fill="${p.mid}"/><path d="M-66 -66 L-48 -90 L-30 -66 Z M30 -84 L48 -110 L66 -84 Z" fill="${p.near}"/><path d="M-9 -78 a9 11 0 0 1 18 0 V-58 H-9 Z M-52 -44 h8 v14 h-8 Z M44 -60 h8 v14 h-8 Z M-7 -36 h14 v14 h-14 Z" fill="#FFE6A8" class="sc-lamp"/></g>`,
    near: `${[[86, 246, '#8B6CFF'], [86, 236, '#F5C451'], [89, 227, '#19D9A2'], [318, 250, '#FF6B8A'], [314, 240, '#4CB4FF']].map(([x, y, c]) => `<rect x="${(x as number) - 27}" y="${y}" width="54" height="9" rx="2.5" fill="${c}"/><rect x="${(x as number) - 23}" y="${(y as number) + 2.6}" width="50" height="3.6" fill="#fff" opacity=".75"/>`).join('')}${[[130, 90], [270, 70], [300, 120]].map(([x, y], i) => `<path class="sc-fly" style="animation-delay:${-i * 1.6}s" d="M${x} ${y} q-11 -8 -20 -1 q9 0 20 7 q11 -7 20 -7 q-9 -7 -20 1 Z" fill="#fff" opacity=".85"/>`).join('')}` }),
  ridge: (p) => ({ sky: orb(286, 128, 30, '#FFD9A0', 2.2),
    mid: '',
    near: `<path d="M56 300 L88 214 L116 232 L140 192 L168 240 L186 300 Z" fill="${p.ground}"/><g transform="translate(140 194)"><path d="M0 0 V-38" stroke="#FFE3CF" stroke-width="3"/><path class="sc-flag" d="M1 -38 L30 -31 L1 -22 Z" fill="#FF5E4D"/></g><path d="M300 258 l10 -14 l14 6 l8 -12 l18 20 Z" fill="${p.near}"/>` }),
  harbour: (p) => ({ sky: `<g fill="#fff" opacity=".12"><ellipse cx="90" cy="70" rx="56" ry="12"/><ellipse cx="124" cy="60" rx="40" ry="11"/><ellipse cx="300" cy="50" rx="50" ry="10"/></g>`,
    far: `<g transform="translate(330 208)"><path d="M-14 0 L-9 -84 H9 L14 0 Z" fill="#E7F6F2"/><path d="M-12.5 -26 H12.5 M-11 -52 H11" stroke="#E0594F" stroke-width="10"/><rect x="-12" y="-98" width="24" height="14" rx="3" fill="${p.near}"/><circle cx="0" cy="-91" r="5" fill="#FFF3B0"/><path class="sc-beam" d="M0 -91 L-330 -140 L-330 -54 Z" fill="#FFF3B0" opacity=".13"/></g>`,
    mid: `<rect x="-40" y="206" width="480" height="100" fill="${p.mid}"/><g stroke="${p.light}" stroke-width="2" stroke-linecap="round" opacity=".28"><path d="M30 222 H84 M130 230 H170 M240 220 H290 M200 244 H250 M60 250 H110 M320 238 H372"/></g>`,
    near: `<g class="sc-boat" transform="translate(120 236)"><path d="M-46 0 H46 L34 21 H-32 Z" fill="#7A4632"/><path d="M-46 0 H46 L44 5 H-43 Z" fill="#C98256"/><path d="M0 0 V-72" stroke="#E9D9C2" stroke-width="3"/><path d="M4 -70 Q42 -38 38 -8 H4 Z" fill="#FFF6E6"/><path d="M-4 -60 Q-32 -34 -30 -8 H-4 Z" fill="#FF8A6B"/></g>` }),
  city: (p) => {
    const gear = (x: number, y: number, r: number, f: string, cls: string) => `<g transform="translate(${x} ${y})"><g class="${cls}"><path d="${Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; const q = i % 4 < 2 ? r : r * 0.82; return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}` }).join(' ')} Z" fill="${f}"/><circle r="${r * 0.36}" fill="${p.sky[1]}"/></g></g>`
    const r = rng(11)
    const win = (x: number, y: number, w: number, h: number) => { let s = ''; for (let j = y + 10; j < y + h - 8; j += 14) for (let i = x + 6; i < x + w - 8; i += 11) if (r() > 0.45) s += `<rect x="${i}" y="${j}" width="5" height="7" rx="1" fill="#FFD98A" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; return s }
    const b = (x: number, w: number, h: number, f: string) => `<rect x="${x}" y="${252 - h}" width="${w}" height="${h}" fill="${f}"/>${win(x, 252 - h, w, h)}`
    return { sky: gear(84, 78, 44, p.far, 'sc-gear') + gear(148, 116, 26, p.mid, 'sc-gear2'), far: b(16, 40, 92, p.far) + b(218, 44, 128, p.far) + b(330, 50, 104, p.far),
      mid: b(60, 48, 128, p.mid) + b(172, 38, 96, p.mid) + b(270, 48, 158, p.mid) + b(360, 50, 84, p.mid) + `<path d="M294 94 V66 M294 66 l-7 12 h14 Z" stroke="${p.mid}" stroke-width="3" fill="${p.mid}"/><circle cx="294" cy="120" r="14" fill="#FFF3D8"/><path d="M294 120 V111 M294 120 L300 124" stroke="${p.near}" stroke-width="2.5" stroke-linecap="round"/>`, near: [[34, 1], [206, 2], [372, 3]].map(([x, i]) => `<path d="M${x} 262 V214" stroke="${p.ground}" stroke-width="4"/>${lantern(x, 208, '#FFD98A', i)}`).join('') } },
  still: (p) => ({ sky: orb(200, 104, 24, '#FFFDF2', 2.6), mid: `<rect x="-40" y="204" width="480" height="100" fill="${p.mid}"/><ellipse cx="200" cy="222" rx="26" ry="5" fill="#fff" opacity=".45"/><ellipse cx="200" cy="236" rx="42" ry="4" fill="#fff" opacity=".22"/><ellipse cx="200" cy="250" rx="62" ry="4" fill="#fff" opacity=".12"/>`,
    near: `${[[70, 258, 1], [330, 252, 0.85], [292, 268, 0.6]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="34" ry="7" fill="${p.near}"/><path d="M0 -3 Q-15 -12 -10 -24 Q-3 -20 0 -3 Q3 -20 10 -24 Q15 -12 0 -3 Q0 -18 0 -28 Q7 -17 0 -3 Q-7 -17 0 -28 Z" fill="#FFC7DE"/></g>`).join('')}<path d="M18 300 Q24 220 12 176 M30 300 Q34 236 38 190 M380 300 Q376 230 390 182" stroke="${p.near}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M12 176 q-3 -15 2 -24 q5 10 -2 24 M38 190 q-2 -14 4 -22 q4 11 -4 22 M390 182 q-4 -14 1 -23 q5 10 -1 23" fill="${p.near}"/>` }),
  bloom: (p) => ({ sky: orb(300, 74, 22, '#FFF0F6', 2.8),
    far: [[60, 210, 1], [140, 220, 0.7], [250, 214, 0.9], [350, 212, 1.1]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 40 Q-4 0 0 -30" stroke="${p.mid}" stroke-width="5" fill="none"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-50" rx="12" ry="21" fill="#FF9CC2" opacity=".85" transform="rotate(${a} 0 -30)"/>`).join('')}<circle cy="-30" r="8" fill="#FFE28A"/></g>`).join(''),
    near: `${[[40, 250], [110, 262], [190, 252], [280, 262], [340, 250]].map(([x, y], i) => `<circle class="sc-fly" style="animation-delay:${-i * 1.3}s" cx="${x}" cy="${y! - 30}" r="${3 + (i % 3)}" fill="${p.light}" opacity=".8"/>`).join('')}` }),
  relay: (p) => ({ sky: `<circle cx="96" cy="66" r="34" fill="#5B6CE8"/><circle cx="106" cy="72" r="34" fill="${p.sky[0]}" opacity=".5"/>`,
    far: `<g transform="translate(300 206)"><path d="M0 0 V-96" stroke="${p.mid}" stroke-width="9"/><path d="M-50 -124 Q0 -66 50 -124 Z" fill="#DCE5FA"/><path d="M0 -98 L0 -138" stroke="#A7B4D0" stroke-width="4"/><circle class="sh-blink" cy="-140" r="5" fill="#FF6B7A"/></g>`,
    mid: [[30, 60], [92, 84], [176, 56], [230, 40], [356, 74]].map(([x, h]) => `<rect x="${x}" y="${246 - h!}" width="46" height="${h}" rx="5" fill="${p.mid}"/>${[0, 1, 2].map((i) => `<rect class="${i === 1 ? 'sh-blink' : ''}" x="${x! + 8 + i * 11}" y="${256 - h!}" width="7" height="5" rx="1.5" fill="${i === 1 ? '#7DF0FF' : '#3E72B8'}"/>`).join('')}`).join(''),
    near: `<path d="M-40 262 H440" stroke="#5AA6FF" stroke-width="2" opacity=".5"/><path d="M60 262 L30 300 M150 262 L140 300 M250 262 L260 300 M340 262 L370 300" stroke="#5AA6FF" stroke-width="1.5" opacity=".35"/>` }),
  veil: (p) => ({ sky: `<g transform="translate(200 96) scale(1.5 .8)" fill="none" stroke-linecap="round">${[[86, '#B388FF', 5], [66, '#8CF7D6', 4], [46, '#FF9CC2', 3], [28, '#fff', 2.5]].map(([r, c, w], i) => `<circle r="${r}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${120 - i * 22} ${50 + i * 12}" opacity="${0.45 + i * 0.12}" class="sc-gear${i % 2 ? '2' : ''}"/>`).join('')}<circle r="15" fill="#05030F"/></g>`,
    mid: [[56, 70, 13], [120, 44, 8], [286, 62, 11], [350, 92, 15]].map(([x, h, w]) => `<path d="M${x! - w!} 250 L${x! - w! * 0.4} ${250 - h!} L${x! + w! * 0.5} ${244 - h!} L${x! + w!} 250 Z" fill="${p.light}" opacity=".5"/><path d="M${x! + w! * 0.5} ${244 - h!} L${x! + w!} 250 H${x} Z" fill="${p.near}" opacity=".7"/>`).join(''),
    near: '' }),
  cradle: (p) => ({ sky: `<g transform="translate(200 128)"><g class="sc-gear">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -22 C-16 -70 -8 -120 0 -150 C8 -120 16 -70 0 -22 Z" fill="${i % 2 ? '#B8FFE8' : '#A996FF'}" opacity=".3" transform="rotate(${i * 30})"/>`).join('')}</g></g>${orb(200, 128, 34, '#F7FFFC', 2.2)}`,
    mid: `<rect x="-40" y="214" width="480" height="90" fill="${p.mid}"/><ellipse cx="200" cy="228" rx="64" ry="6" fill="#fff" opacity=".4"/><ellipse cx="200" cy="244" rx="104" ry="6" fill="#fff" opacity=".2"/>`,
    near: [[60, 268, 1], [130, 280, 0.7], [280, 276, 0.8], [344, 266, 1.1]].map(([x, y, k], i) => `<g class="sc-fly" style="animation-delay:${-i * 1.7}s"><g transform="translate(${x} ${y}) scale(${k})"><circle r="16" fill="#8CF7D6" opacity=".18"/><path d="M0 -12 C9 -12 11 -3 11 2 C11 9 6 12 0 12 C-6 12 -11 9 -11 2 C-11 -3 -9 -12 0 -12 Z" fill="#F7FFFC"/><rect x="-7" y="-3" width="14" height="7" rx="3.5" fill="#0A0D18"/></g></g>`).join('') }),
  summit: (p) => ({ sky: `<g opacity=".15"><g class="sc-rays">${Array.from({ length: 12 }, (_, i) => { const a = Math.PI + (i / 11) * Math.PI; return `<path d="M200 178 L${(200 + Math.cos(a) * 380).toFixed(0)} ${(178 + Math.sin(a) * 380).toFixed(0)} L${(200 + Math.cos(a + 0.12) * 380).toFixed(0)} ${(178 + Math.sin(a + 0.12) * 380).toFixed(0)} Z" fill="#FFF1C4"/>` }).join('')}</g></g>${orb(200, 172, 38, '#FFF3CC', 2)}`,
    mid: `<path d="M-40 226 Q30 206 90 222 T230 216 T440 224 V300 H-40 Z" fill="#fff" opacity=".16"/>`,
    near: `<path d="M120 300 L176 226 L200 214 L228 228 L290 300 Z" fill="${p.ground}"/><g transform="translate(200 216)"><path d="M-22 0 V-42 a22 22 0 0 1 44 0 V0 H13 V-40 a13 13 0 0 0 -26 0 V0 Z" fill="${p.near}" stroke="#FFE3A0" stroke-width="1.5"/><circle cx="0" cy="-30" r="4" fill="#FFF7DA" class="sc-lamp"/></g><path d="M-40 268 Q60 246 140 266 T440 256 V300 H-40 Z" fill="#fff" opacity=".12"/>` }),
}

export function sceneInner(keyIn: string, uid: string): string {
  const key = (keyIn === 'dawn' ? 'summit' : keyIn in P ? keyIn : 'midnight') as Exclude<SceneKey, 'dawn'>
  const p = P[key]
  const x = PROPS[key](p)
  const seed = key.length * 97 + key.charCodeAt(0)
  const soft = key === 'harbour' || key === 'still' || key === 'woods' || key === 'bloom' || key === 'cradle'
  return `<defs><linearGradient id="${uid}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset=".55" stop-color="${p.sky[1]}"/><stop offset="1" stop-color="${p.sky[2]}"/></linearGradient></defs>
<rect x="-40" y="0" width="480" height="300" fill="url(#${uid}s)"/>
<g class="sc-1">${stars(key === 'nebula' || key === 'veil' || key === 'relay' ? 70 : key === 'summit' || key === 'ridge' ? 18 : 42, seed, 150)}${x.sky ?? ''}</g>
<g class="sc-2"><path d="${range(200, key === 'ridge' || key === 'summit' ? 90 : 56, 46, seed + 3, !soft)}" fill="${p.far}" opacity=".75"/>${x.far ?? ''}</g>
<g class="sc-3"><path d="${range(232, key === 'ridge' ? 78 : 34, 58, seed + 9, !soft)}" fill="${p.mid}"/>${x.mid ?? ''}</g>
<g class="sc-4"><path d="${range(260, 12, 80, seed + 21, false)}" fill="${p.near}"/>${x.near ?? ''}<path d="${range(282, 8, 96, seed + 31, false)}" fill="${p.ground}"/></g>`
}
export const sceneGround = (key: string) => (P[(key === 'dawn' ? 'summit' : key) as Exclude<SceneKey, 'dawn'>] ?? P.midnight).ground
