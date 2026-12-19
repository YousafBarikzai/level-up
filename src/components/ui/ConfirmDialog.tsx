import { Button } from './primitives'
import { Sheet } from './Sheet'

export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onCancel, children, confirmDisabled }: {
  open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void
  children?: React.ReactNode; confirmDisabled?: boolean
}) {
  return (
    <Sheet
      open={open} onClose={onCancel} title={title}
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" full onClick={onCancel}>Cancel</Button>
          <Button variant="danger" full onClick={onConfirm} disabled={confirmDisabled}>{confirmLabel}</Button>
        </div>
      }
    >
      <p className="text-ink2">{body}</p>
      {children}
    </Sheet>
  )
}
