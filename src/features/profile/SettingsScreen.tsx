import { useRef, useState, type ReactNode } from 'react'
import { Download, RotateCcw, Smartphone, Upload } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { Button, Field, SectionHeader, Segmented, Switch, inputCls } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { toLocalDate } from '../../domain/dates'

export function SettingsScreen() {
  const state = useGameStore()
  const toast = useUiStore((s) => s.pushToast)
  const install = useInstallPrompt()
  const fileRef = useRef<HTMLInputElement>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')
  const [importErr, setImportErr] = useState('')
  const [showHowTo, setShowHowTo] = useState(false)
  if (!state.profile) return null
  const s = state.profile.settings

  const exportData = () => {
    const blob = new Blob([state.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `level-up-backup-${toLocalDate()}.json`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    toast({ kind: 'info', title: 'Backup downloaded', subtitle: 'Keep it somewhere safe' }, 3000)
  }
  const onImport = async (f?: File) => {
    if (!f) return
    try { state.importJson(await f.text()); setImportErr(''); toast({ kind: 'info', title: 'Backup restored' }, 3000) }
    catch (e) { const m = e instanceof Error ? e.message : 'Invalid file'; setImportErr(m); toast({ kind: 'error', title: 'Could not import', subtitle: m }, 4000) }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <Screen title="Settings" back>
      <section className="mt-1" aria-label="Preferences">
        <SectionHeader title="Preferences" />
        <div className="rows">
          <Row label="Week starts on">
            <div className="w-40"><Segmented label="Week starts on" value={String(s.weekStartsOn) as '0' | '1'} onChange={(v) => state.updateSettings({ weekStartsOn: Number(v) as 0 | 1 })} options={[{ value: '1', label: 'Mon' }, { value: '0', label: 'Sun' }]} /></div>
          </Row>
          <Row label="Haptics"><Switch label="Haptics" checked={s.haptics} onChange={(v) => state.updateSettings({ haptics: v })} /></Row>
          <Row label="Reduce motion" sub={s.reducedMotion === 'system' ? 'Following your phone setting' : undefined}>
            <div className="w-44"><Segmented label="Reduce motion" value={s.reducedMotion} onChange={(v) => state.updateSettings({ reducedMotion: v })} options={[{ value: 'system', label: 'Auto' }, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} /></div>
          </Row>
        </div>
      </section>

      <section className="mt-7" aria-label="Data">
        <SectionHeader title="App & data" />
        <div className="space-y-2.5">
          {!install.standalone && (
            <Button variant="secondary" full onClick={() => (install.canPrompt ? install.prompt() : setShowHowTo(true))}>
              <Smartphone size={18} /> Install app on home screen
            </Button>
          )}
          <Button variant="secondary" full onClick={exportData}><Download size={18} /> Export backup</Button>
          <Button variant="secondary" full onClick={() => fileRef.current?.click()}><Upload size={18} /> Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} aria-label="Choose backup file" />
          {importErr && <p role="alert" className="text-[0.8125rem] text-danger">{importErr}</p>}
          <Button variant="danger" full onClick={() => { setResetText(''); setResetOpen(true) }}><RotateCcw size={18} /> Reset all data</Button>
        </div>
        <p className="mt-4 text-center text-[0.75rem] text-ink3">Level Up 4.0 · Your data is stored on this device only</p>
      </section>

      <ConfirmDialog
        open={resetOpen} title="Reset everything?" confirmLabel="Erase all data"
        confirmDisabled={resetText !== 'RESET'}
        body="This permanently deletes your profile, skills, missions and history from this device. Export a backup first if you might want it back."
        onCancel={() => setResetOpen(false)}
        onConfirm={() => { setResetOpen(false); state.resetAll() }}
      >
        <div className="mt-4"><Field label="Type RESET to confirm">{(id) => <input id={id} className={inputCls} value={resetText} autoCapitalize="characters" onChange={(e) => setResetText(e.target.value)} />}</Field></div>
      </ConfirmDialog>

      <Sheet open={showHowTo} onClose={() => setShowHowTo(false)} title="Install Level Up" footer={<Button size="lg" full onClick={() => setShowHowTo(false)}>Got it</Button>}>
        <ol className="list-decimal space-y-2 pl-5 pb-2 text-ink2">
          <li>Open Level Up in <b className="text-ink">Chrome</b> or <b className="text-ink">Samsung Internet</b>.</li>
          <li>Tap the menu (⋮ in Chrome, ☰ in Samsung Internet).</li>
          <li>Choose <b className="text-ink">Add to Home screen</b> or <b className="text-ink">Install app</b>.</li>
          <li>Confirm. Level Up now opens full-screen from your home screen and works offline.</li>
        </ol>
      </Sheet>
    </Screen>
  )
}

function Row({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 py-2.5">
      <div className="min-w-0"><p className="font-medium">{label}</p>{sub && <p className="text-[0.75rem] text-ink3">{sub}</p>}</div>
      {children}
    </div>
  )
}
