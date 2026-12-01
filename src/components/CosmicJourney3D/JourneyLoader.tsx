// src/components/CosmicJourney3D/JourneyLoader.tsx
'use client'

import { useEffect, useState } from 'react'
import { Light, type Object3D } from 'three'
import { useThree } from '@react-three/fiber'
import { useStore } from 'zustand'
import { FIRST_VISIT_MIN_MS, REVEAL_MS, loadStore, reportLoad, SEEN_KEY } from './loader'
import { journeyFrame } from './store'
import { getLenis } from './scrollEngine'
import { compileScene } from './rendererLifecycle'
import { LoaderView } from './LoaderView'
import { beatIndexForSlug } from './navigation'
import { storySlug } from './storyView'
import { readCapture } from './capture'

export const FLIGHT_SCENES = 'journey-flight-scenes'

/** Frames the flight's opening is drawn behind the loader so buffers, textures and glyphs upload early. */
const WARMUP_FRAMES = 4

/** Compile the landing shot before reveal and prewarm one later scene at a time during idle time. */
export function Precompile() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    let cancelled = false
    let frame = 0
    let cancelIdle = () => {}
    const compile = async (root: Object3D) => {
      try {
        await compileScene(gl, root, camera, () => cancelled, scene)
      } catch {
        // Three will try again when the material is first drawn.
      }
    }

    reportLoad(0.35)
    frame = requestAnimationFrame(async () => {
      const flight = scene.getObjectByName(FLIGHT_SCENES)
      const beats = flight?.children ?? []
      const slug = storySlug(window.location.hash)
      // The finale constellation is the last child, after the beat scenes.
      const linkedBeat = slug === 'lets-talk' ? beats.length - 2 : beatIndexForSlug(slug)
      const firstBeat = Math.max(0, linkedBeat)
      const firstScenes = beats.slice(Math.max(0, firstBeat - 1), firstBeat + 2)
      if (firstBeat >= beats.length - 3 && beats.at(-1)) firstScenes.push(beats.at(-1)!)
      const surroundings = scene.children.filter((root) => root !== flight && !(root instanceof Light))
      const capture = readCapture().enabled

      await Promise.all((capture ? [scene] : [...surroundings, ...new Set(firstScenes)]).map(compile))
      if (cancelled) return

      reportLoad(0.85)
      journeyFrame.warmup = capture || linkedBeat < 1
      let warmupFrames = 0
      const warmup = () => {
        if (++warmupFrames < WARMUP_FRAMES) {
          frame = requestAnimationFrame(warmup)
          return
        }
        journeyFrame.warmup = false
        reportLoad(1, true)
        const remaining = beats.filter((beat) => !firstScenes.includes(beat))
        if (capture || !remaining.length) return
        const schedule = () => {
          if (cancelled || !remaining.length) return
          if (typeof window.requestIdleCallback === 'function') {
            const id = window.requestIdleCallback(prewarm)
            cancelIdle = () => window.cancelIdleCallback(id)
          } else {
            const id = window.setTimeout(prewarm, 100)
            cancelIdle = () => window.clearTimeout(id)
          }
        }
        const prewarm = async () => {
          const beat = remaining.shift()
          if (beat && !cancelled) await compile(beat)
          schedule()
        }
        const id = window.setTimeout(schedule, REVEAL_MS)
        cancelIdle = () => window.clearTimeout(id)
      }
      frame = requestAnimationFrame(warmup)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      cancelIdle()
      journeyFrame.warmup = false
    }
  }, [gl, scene, camera])
  return null
}

function readSeen(): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen(): void {
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // private mode / blocked storage: the loader just keeps its first-visit pacing
  }
}

/**
 * DOM overlay over the canvas: the point of light from the server first paint
 * keeps brightening with real progress, then fades into the opening's cloud.
 * Scrolling is locked until then. A first visit holds at least FIRST_VISIT_MIN_MS.
 */
export function JourneyLoader() {
  const { progress, done, linked } = useStore(loadStore)
  const [stage, setStage] = useState<'loading' | 'revealing' | 'gone'>('loading')
  const [minUntil] = useState(() => performance.now() + (readSeen() ? 0 : FIRST_VISIT_MIN_MS))

  useEffect(() => {
    // Scroll stays locked while loading. Once done, the lock lifts while the
    // loader still covers the screen, so a deep link can position the story
    // behind it before the reveal shows anything.
    const root = document.documentElement
    const previous = root.style.overflow
    const lenis = getLenis()
    const locked = stage === 'loading' && !done
    if (locked) {
      root.style.overflow = 'hidden'
      lenis?.stop()
    }
    return () => {
      if (locked) {
        root.style.overflow = previous
        lenis?.start()
      }
    }
  }, [stage, done])

  useEffect(() => {
    if (!done || !linked || stage !== 'loading') return
    const wait = Math.max(0, minUntil - performance.now())
    const reveal = window.setTimeout(() => {
      markSeen()
      setStage('revealing')
    }, wait)
    return () => window.clearTimeout(reveal)
  }, [done, linked, stage, minUntil])

  useEffect(() => {
    if (stage !== 'revealing') return
    const gone = window.setTimeout(() => setStage('gone'), REVEAL_MS)
    return () => window.clearTimeout(gone)
  }, [stage])

  if (stage === 'gone') return null
  return <LoaderView progress={progress} revealing={stage === 'revealing'} />
}
