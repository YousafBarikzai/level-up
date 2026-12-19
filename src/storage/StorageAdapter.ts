import type { GameState } from '../domain/types'

/** Swap implementations (localStorage → IndexedDB → cloud) without touching the store. */
export interface StorageAdapter {
  load(): GameState | null
  save(state: GameState): void
  clear(): void
}
