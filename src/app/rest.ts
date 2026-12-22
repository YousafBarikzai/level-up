/** Artwork that has scrolled out of view stops moving, so it costs no battery. It carries on when it comes back. */
export function restOffscreen() {
  if (!('IntersectionObserver' in window)) return
  const io = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('resting', !e.isIntersecting) }, { rootMargin: '60px' })
  const seen = new WeakSet<Element>()
  const scan = (n: Node) => {
    if (!(n instanceof Element)) return
    for (const el of [n, ...n.querySelectorAll('svg')]) {
      if (el.tagName !== 'svg' || seen.has(el) || el.classList.contains('lucide') || el.classList.contains('still') || el.closest('[aria-modal]')) continue
      seen.add(el); io.observe(el)
    }
  }
  new MutationObserver((ms) => { for (const m of ms) { m.addedNodes.forEach(scan); m.removedNodes.forEach((n) => { if (n instanceof Element) for (const el of [n, ...n.querySelectorAll('svg')]) if (seen.has(el) && !el.isConnected) { io.unobserve(el); seen.delete(el) } }) } }).observe(document.body, { childList: true, subtree: true })
}
