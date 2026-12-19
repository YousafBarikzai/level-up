import { useGameStore } from '../store/useGameStore'

export function haptic(pattern: number | number[] = 12) {
  try {
    if (useGameStore.getState().profile?.settings.haptics && 'vibrate' in navigator) navigator.vibrate(pattern)
  } catch { /* ignore */ }
}
