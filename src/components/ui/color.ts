/** Readable text colour (dark or white) for content placed on a given hex background. */
export function onColor(hex: string): string {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
  const lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  // white wins when contrast(white) >= contrast(dark)
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.0049 ? '#FFFFFF' : '#0A0D18'
}
