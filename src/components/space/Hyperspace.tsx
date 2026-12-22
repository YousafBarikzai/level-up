import { useEffect, useRef } from 'react'

/** Star streaks around a vanishing point. `at` maps seconds to speed (0..1) so a jump can build up and brake. */
export function Hyperspace({ at, colors = ['#FFFFFF', '#A9D8FF', '#B9A6FF', '#8CF7D6'], cy = 0.4 }: { at: (t: number) => number; colors?: string[]; cy?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const speed = useRef(at)
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')
    if (!g) return
    const k = Math.min(1.5, devicePixelRatio || 1)
    const w = (cv.width = cv.clientWidth * k), h = (cv.height = cv.clientHeight * k)
    const X = w / 2, Y = h * cy, R = Math.hypot(w, h) * 0.62
    const s = Array.from({ length: 170 }, (_, i) => ({ a: Math.random() * Math.PI * 2, z: Math.random(), v: 0.5 + Math.random(), c: colors[i % colors.length] }))
    let raf = 0, t0 = 0, last = 0
    const tick = (t: number) => {
      if (!t0) { t0 = t; last = t }
      const dt = Math.min(0.05, (t - last) / 1000); last = t
      const v = speed.current((t - t0) / 1000)
      g.clearRect(0, 0, w, h)
      g.lineCap = 'round'
      for (const p of s) {
        p.z += dt * p.v * (0.05 + v * 1.5) * (0.25 + p.z)
        if (p.z > 1) { p.z = 0.02 + Math.random() * 0.1; p.a = Math.random() * Math.PI * 2 }
        const r = p.z * p.z * R + 6, len = Math.max(1.5 * k, v * v * r * 0.85)
        const cos = Math.cos(p.a), sin = Math.sin(p.a)
        g.globalAlpha = Math.min(1, p.z * 2.4)
        g.strokeStyle = p.c
        g.lineWidth = (0.6 + p.z * 2.2) * k
        g.beginPath(); g.moveTo(X + cos * r, Y + sin * r); g.lineTo(X + cos * (r + len), Y + sin * (r + len)); g.stroke()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
