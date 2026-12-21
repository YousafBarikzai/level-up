export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

/** Native share sheet first; clipboard as the fallback. Never throws. */
export async function shareText(p: { title: string; text: string; url?: string }): Promise<ShareOutcome> {
  try {
    if (navigator.share) {
      await navigator.share(p.url ? { title: p.title, text: p.text, url: p.url } : { title: p.title, text: p.text })
      return 'shared'
    }
  } catch (e) {
    if ((e as DOMException)?.name === 'AbortError') return 'cancelled'
  }
  return copyText(p.url ? `${p.text}\n${p.url}` : p.text)
}

export async function copyText(text: string): Promise<ShareOutcome> {
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'
      document.body.appendChild(ta); ta.select()
      const ok = document.execCommand('copy'); ta.remove()
      return ok ? 'copied' : 'failed'
    } catch { return 'failed' }
  }
}

export function outcomeMessage(o: ShareOutcome): string | null {
  return o === 'shared' ? 'Shared' : o === 'copied' ? 'Copied to clipboard' : o === 'failed' ? 'Could not share. Select and copy the code instead.' : null
}
