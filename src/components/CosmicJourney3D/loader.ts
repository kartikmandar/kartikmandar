// src/components/CosmicJourney3D/loader.ts
// Real load progress for the loader: the point of light brightens as the
// first shot is ready to show.
import { createStore } from 'zustand'

export interface LoadState {
  /** 0..1, monotonic. */
  progress: number
  /** The first shot is compiled and warmed up. */
  done: boolean
  /** Any deep link has been applied behind the loader (it may reveal the story now). */
  linked: boolean
}

export const loadStore = createStore<LoadState>(() => ({ progress: 0.05, done: false, linked: false }))

export function resetLoad(): void {
  loadStore.setState(loadStore.getInitialState())
}

/** Called once the opening position (deep link or top) is settled behind the loader. */
export function reportLinked(): void {
  loadStore.setState({ linked: true })
}

/** Advances progress (never backwards). */
export function reportLoad(progress: number, done = false): void {
  const s = loadStore.getState()
  loadStore.setState({ progress: Math.max(s.progress, Math.min(1, progress)), done: s.done || done, linked: s.linked })
}

/** Minimum time the loader stays up on a first visit, so the reveal reads as an opening. */
export const FIRST_VISIT_MIN_MS = 650
/** Duration of the loader's point of light fading into the cloud the story opens on. */
export const REVEAL_MS = 700
export const SEEN_KEY = 'journey:seen'

/** Glow geometry for a progress value: one source of truth for SSR and client. */
export function glowFor(progress: number): { core: number; halo: number; spread: number } {
  const p = Math.max(0, Math.min(1, progress))
  return { core: 4 + 4 * p, halo: 10 + 46 * p, spread: 40 + 160 * p }
}
