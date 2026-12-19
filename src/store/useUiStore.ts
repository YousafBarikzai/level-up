import { create } from 'zustand'
import type { LevelUp } from './useGameStore'

export interface Toast {
  id: number
  kind: 'xp' | 'info' | 'milestone' | 'error'
  title: string
  subtitle?: string
  undoCompletionId?: string
}

export type SheetState =
  | { type: 'quest'; questId?: string; skillId?: string }
  | { type: 'skill'; skillId?: string }
  | null

export interface FxEvent { id: number; x: number; y: number; text: string; color: string }

interface UiState {
  sheet: SheetState
  openQuest(opts?: { questId?: string; skillId?: string }): void
  openSkill(skillId?: string): void
  closeSheet(): void
  fx: FxEvent[]
  burst(e: Omit<FxEvent, 'id'>): void
  removeFx(id: number): void
  toasts: Toast[]
  levelUps: LevelUp[]
  pushToast(t: Omit<Toast, 'id'>, ms?: number): void
  dismissToast(id: number): void
  queueLevelUps(l: LevelUp[]): void
  shiftLevelUp(): void
  announce: string
  say(msg: string): void
}

let n = 0
export const useUiStore = create<UiState>((set, get) => ({
  sheet: null,
  openQuest(opts) { set({ sheet: { type: 'quest', ...opts } }) },
  openSkill(skillId) { set({ sheet: { type: 'skill', skillId } }) },
  closeSheet() { set({ sheet: null }) },
  fx: [],
  burst(e) {
    const id = ++n
    set({ fx: [...get().fx.slice(-3), { ...e, id }] })
    setTimeout(() => get().removeFx(id), 1400)
  },
  removeFx(id) { set({ fx: get().fx.filter((f) => f.id !== id) }) },
  toasts: [],
  levelUps: [],
  announce: '',
  pushToast(t, ms = 5000) {
    const id = ++n
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] })
    setTimeout(() => get().dismissToast(id), ms)
  },
  dismissToast(id) {
    set({ toasts: get().toasts.filter((t) => t.id !== id) })
  },
  queueLevelUps(l) {
    // player first, then skills
    const sorted = [...l].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'player' ? -1 : 1))
    set({ levelUps: [...get().levelUps, ...sorted] })
  },
  shiftLevelUp() {
    set({ levelUps: get().levelUps.slice(1) })
  },
  say(msg) {
    set({ announce: '' })
    setTimeout(() => set({ announce: msg }), 30)
  },
}))
