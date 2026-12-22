import { useEffect, useMemo, useState } from 'react'
import { Download, Link2, Share2 } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { useNovaLook } from '../../components/fx/Nova'
import { useUiStore } from '../../store/useUiStore'
import { useGameStore } from '../../store/useGameStore'
import { equipped } from '../../domain/items'
import { cardToPng, type CardLook } from '../../lib/shareCard'
import { copyText, shareText } from '../../lib/share'

export function useCardLook(): CardLook {
  const nova = useNovaLook()
  const bg = useGameStore((s) => equipped(s, 'bg'))
  return useMemo(() => ({ ...nova, bg }), [nova, bg])
}

/** One share flow for every card: image through the phone's share sheet, then download, then copy. */
export function ShareSheet({ svg, title, alt, text, url, file, onClose }: { svg: string; title: string; alt: string; text: string; url?: string; file: string; onClose: () => void }) {
  const toast = useUiStore((s) => s.pushToast)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState('')
  const link = url ?? location.href.split('#')[0]
  useEffect(() => {
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [svg])
  const download = async () => {
    setBusy(true)
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(await cardToPng(svg)); a.download = file
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      toast({ kind: 'info', title: 'Card saved', subtitle: 'Check your downloads' }, 2800)
    } catch { toast({ kind: 'error', title: 'Could not create the image' }, 3000) }
    setBusy(false)
  }
  const share = async () => {
    setBusy(true)
    try {
      const f = new File([await cardToPng(svg)], file, { type: 'image/png' })
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title, text: `${text} ${link}` })
      else if ((await shareText({ title, text, url: link })) === 'copied') toast({ kind: 'info', title: 'Copied to clipboard' }, 2400)
    } catch (e) { if ((e as DOMException)?.name !== 'AbortError') await download() }
    setBusy(false)
  }
  const copy = async () => {
    const o = await copyText(`${text} ${link}`)
    toast({ kind: o === 'failed' ? 'error' : 'info', title: o === 'failed' ? 'Could not copy' : 'Link copied' }, 2200)
  }
  return (
    <Sheet open onClose={onClose} title={title} footer={
      <div className="grid grid-cols-[1fr_auto_auto] gap-2.5">
        <Button size="lg" onClick={share} disabled={busy}><Share2 size={18} /> Share</Button>
        <Button size="lg" variant="secondary" onClick={download} disabled={busy} aria-label="Download image"><Download size={18} /></Button>
        <Button size="lg" variant="secondary" onClick={copy} aria-label="Copy link"><Link2 size={18} /></Button>
      </div>}>
      {preview && <img src={preview} alt={alt} className="mx-auto w-full max-w-[290px] rounded-[18px]" />}
    </Sheet>
  )
}
