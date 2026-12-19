// src/components/CosmicJourney3D/JourneyNav.tsx
'use client'

import { useChromeStore } from '@/components/SiteChrome/chromeStore'

// Deep links and keyboard for the journey:
// - the URL hash follows the beat on screen (/my-story#rri-research),
//   and loading a link with a hash flies straight to that beat after the loader;
// - #choose does the same for the choice of mass, focusing the slider, and the
//   hash reads #choose while the choice is on screen ("Try another star" and the
//   chapter rail's opening tick fly back there);
// - J / → next beat, K / ← previous beat, Esc skips to the end; focus moves to
//   the beat's heading so screen readers hear where they landed;
// - a "Skip the story" link appears on keyboard focus.

import { useEffect } from 'react'
import { useStore } from 'zustand'
import { BEATS } from './registry'
import { journeyFrame, journeyStore } from './store'
import { scrollToProgress } from './scrollEngine'
import { beatIndexForSlug, beatTargetProgress, choiceTargetProgress, flightProgressForSlug, slugFor } from './navigation'
import { STAR_MASS_ID } from './MassChoice'
import { loadStore, reportLinked } from './loader'
import { BEAT_HEADING_ID } from './Overlay'
import { currentFlightSlug } from './storyPosition'
import { replaceStoryLocation, storySlug } from './storyView'
import { readCapture } from './capture'

function focusWhenReady(id: string, slug?: string): void {
  const deadline = performance.now() + 1200
  const attempt = () => {
    const element = document.getElementById(id)
    if (element && (!slug || element.dataset.storySlug === slug)) {
      element.focus({ preventScroll: true })
      if (document.activeElement === element) return
    }
    // The overlay mounts asynchronously and its fade can briefly hide a control.
    if (performance.now() < deadline) requestAnimationFrame(attempt)
  }
  requestAnimationFrame(attempt)
}

/** Moves focus to the visible beat's heading without scrolling. */
export function focusBeatHeading(slug: string): void {
  focusWhenReady(BEAT_HEADING_ID, slug)
}

function focusStarChoice(): void {
  focusWhenReady(STAR_MASS_ID)
}

/** Flies back to the choice of mass and focuses the slider ("Try another star", decision 9.4). */
export function jumpToChoice(): void {
  scrollToProgress(choiceTargetProgress(), { onComplete: focusStarChoice })
}

function jumpTo(index: number): void {
  const i = Math.max(0, Math.min(BEATS.length - 1, index))
  scrollToProgress(beatTargetProgress(i), { onComplete: () => focusBeatHeading(slugFor(BEATS[i]!.id)) })
}

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

export function JourneyNav() {
  const loaded = useStore(loadStore, (s) => s.done)
  const capture = readCapture().enabled

  // Initial link before reveal, then follow fragment navigation in the open flight.
  useEffect(() => {
    if (!loaded || capture) return
    const followLink = () => {
      const hash = window.location.hash
      const progress = flightProgressForSlug(hash)
      if (progress === undefined) return
      const slug = storySlug(hash)
      const focus = slug === 'choose' ? focusStarChoice : undefined
      const onComplete = beatIndexForSlug(slug) >= 0 || slug === 'lets-talk' ? () => focusBeatHeading(slug) : focus
      scrollToProgress(progress, { immediate: true, onComplete })
    }
    followLink()
    reportLinked()
    window.addEventListener('hashchange', followLink)
    let lastSlug = currentFlightSlug()
    const sync = () => {
      const slug = currentFlightSlug()
      if (slug === lastSlug) return
      lastSlug = slug
      replaceStoryLocation(slug)
    }
    const timer = window.setInterval(sync, 400)
    return () => {
      window.removeEventListener('hashchange', followLink)
      window.clearInterval(timer)
    }
  }, [loaded, capture])

  // Keyboard: J/→ next, K/← previous, Esc to the end.
  useEffect(() => {
    if (capture) return
    const onKey = (e: KeyboardEvent) => {
      if (!loaded || e.defaultPrevented || useChromeStore.getState().overlay) return
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      const inOpening = journeyFrame.flight <= 0
      const i = journeyStore.getState().activeIndex
      if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowRight') {
        e.preventDefault()
        jumpTo(inOpening ? 0 : i + 1)
      } else if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowLeft') {
        e.preventDefault()
        if (inOpening || i === 0) scrollToProgress(0)
        else jumpTo(i - 1)
      } else if (e.key === 'Escape') {
        jumpTo(BEATS.length - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [capture, loaded])

  return (
    <a
      href={`#${slugFor(BEATS[BEATS.length - 1]!.id)}`}
      className="journey-skip-link"
      onClick={(e) => {
        e.preventDefault()
        jumpTo(BEATS.length - 1)
      }}
    >
      Skip the story (J / K to move between chapters)
      <style>{`.journey-skip-link{position:fixed;left:16px;top:16px;z-index:30;padding:10px 14px;border-radius:6px;background:#eef2ff;color:#04050b;font:500 13px/1.2 var(--font-jetbrains-mono),ui-monospace,monospace;transform:translateY(-200%);transition:transform 160ms ease}.journey-skip-link:focus-visible{transform:translateY(0);outline:2px solid #5ee7ff;outline-offset:2px}`}</style>
    </a>
  )
}
