import { create } from 'zustand'
import type { Boss } from '../domain/types'
import type { LevelUp } from './useGameStore'
import { NOVA_LINES } from '../domain/cosmetics'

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
export interface Flight { id: number; x: number; y: number; orbs: number }

export type Celebration =
  | { type: 'level'; from: number; to: number }
  | { type: 'boss'; boss: Boss }
  | { type: 'skill'; skillId: string; from: number; to: number }
  | { type: 'unlock'; title: string; subtitle: string; icon: string; color?: string }

const ORDER: Record<Celebration['type'], number> = { level: 0, boss: 1, skill: 2, unlock: 3 }

export type NovaMood = 'idle' | 'happy' | 'celebrate' | 'proud' | 'sleepy'

interface UiState {
  sheet: SheetState
  openQuest(opts?: { questId?: string; skillId?: string }): void
  openSkill(skillId?: string): void
  closeSheet(): void
  fx: FxEvent[]
  burst(e: Omit<FxEvent, 'id'>): void
  removeFx(id: number): void
  flights: Flight[]
  flyXp(f: Omit<Flight, 'id'>): void
  removeFlight(id: number): void
  toasts: Toast[]
  celebrations: Celebration[]
  pushToast(t: Omit<Toast, 'id'>, ms?: number): void
  dismissToast(id: number): void
  queueLevelUps(l: LevelUp[]): void
  queueCelebrations(c: Celebration[]): void
  shiftCelebration(): void
  nova: { mood: NovaMood; line: string; key: number }
  novaReact(mood: NovaMood, line: string, ms?: number): void
  novaSpeak(): void
  announce: string
  say(msg: string): void
}

let n = 0
let novaTimer: ReturnType<typeof setTimeout> | undefined
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]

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
  flights: [],
  flyXp(f) {
    const id = ++n
    set({ flights: [...get().flights.slice(-2), { ...f, id }] })
    setTimeout(() => get().removeFlight(id), 1600)
  },
  removeFlight(id) { set({ flights: get().flights.filter((f) => f.id !== id) }) },
  toasts: [],
  celebrations: [],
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
    const c: Celebration[] = l.map((x) => (x.kind === 'player' ? { type: 'level', from: x.from, to: x.to } : { type: 'skill', skillId: x.skillId!, from: x.from, to: x.to }))
    get().queueCelebrations(c)
  },
  queueCelebrations(c) {
    // dramatic order: player level, boss, skill level, achievements. Stable within a kind.
    const all = [...get().celebrations, ...c].map((x, i) => ({ x, i }))
    all.sort((a, b) => ORDER[a.x.type] - ORDER[b.x.type] || a.i - b.i)
    set({ celebrations: all.map((a) => a.x) })
  },
  shiftCelebration() {
    set({ celebrations: get().celebrations.slice(1) })
  },
  nova: { mood: 'idle', line: pick(NOVA_LINES.welcome), key: 0 },
  novaReact(mood, line, ms = 5200) {
    clearTimeout(novaTimer)
    set({ nova: { mood, line, key: get().nova.key + 1 } })
    novaTimer = setTimeout(() => set({ nova: { mood: 'idle', line: '', key: get().nova.key + 1 } }), ms)
  },
  novaSpeak() {
    get().novaReact('happy', pick(NOVA_LINES.idle), 4200)
  },
  say(msg) {
    set({ announce: '' })
    setTimeout(() => set({ announce: msg }), 30)
  },
}))
