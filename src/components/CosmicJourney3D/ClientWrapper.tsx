'use client'

import { Component, useCallback, useEffect, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { createPortal } from 'react-dom'
import { GlobalAudioButton } from '@/components/GlobalAudioButton'
import { CalmStory } from './CalmStory'
import { readCapture } from './capture'
import { LoaderView } from './LoaderView'
import { chooseView, isStoryView, readStoredView, replaceStoryLocation, storeView, storySlug, type StoryView } from './storyView'
import { currentFlightSlug, currentTimelineSlug, timelineTarget } from './storyPosition'
import { readJourneyEnv, type JourneyEnv } from './tiers'

// dynamic(..., { ssr: false }) is only allowed inside a Client Component in
// Next.js 16 (Server Components reject it). This thin client wrapper keeps the
// heavy WebGL journey (three / R3F / postprocessing) from evaluating during
// SSR.
// The server renders the loader's first paint (title + point of light) so the
// page is never black while the 3D bundle loads; the client loader continues it.
const CosmicJourney3D = dynamic(() => import('./index'), {
  ssr: false,
  loading: () => <LoaderView progress={0.05} />,
})

/** A crash in a view, or a failed 3D download, hands over to the next simplest view. */
class StoryBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: unknown) {
    console.error('This view of the story failed, switching to a simpler one.', error)
    this.props.onFail()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}

const VIEW_BUTTON = 'mono-label fixed bottom-7 left-6 z-[var(--z-floating)] inline-flex min-h-11 items-center rounded-full border border-border bg-background/70 px-4 text-foreground backdrop-blur transition-colors hover:border-ember hover:text-ember'

export default function CosmicJourney3DClient() {
  // Null until the browser probe runs, so the server and first paint show the loader.
  const [view, setView] = useState<StoryView | null>(null)
  const [environment, setEnvironment] = useState<JourneyEnv | null>(null)
  const [canFly, setCanFly] = useState(false)
  const [controls, setControls] = useState<HTMLElement | null>(null)
  const capture = readCapture()

  /* eslint-disable react-hooks/set-state-in-effect -- one-time init: reads browser APIs (matchMedia, webgl2 probe) only available after mount */
  useEffect(() => {
    setControls(document.getElementById('story-header-controls'))
    const env = readJourneyEnv()
    setEnvironment(env)
    const capable = capture.enabled || (env.webgl2 && !env.softwareRenderer)
    const requested = new URLSearchParams(window.location.search).get('view')
    setCanFly(capable)
    setView(capture.enabled ? 'flight' : chooseView({ requested, stored: readStoredView(), reducedMotion: env.reducedMotion, canFly: capable }))

    // Follow a system setting change, unless the visitor has chosen a view themselves.
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      if (capture.enabled || isStoryView(new URLSearchParams(window.location.search).get('view')) || readStoredView()) return
      setView(chooseView({ requested: null, stored: null, reducedMotion: motion.matches, canFly: capable }))
    }
    motion.addEventListener('change', onChange)
    return () => motion.removeEventListener('change', onChange)
  }, [capture.enabled])
  /* eslint-enable react-hooks/set-state-in-effect */

  // globals.css shows the article in the timeline view. During the flight it stays hidden, out of the tab order.
  useEffect(() => {
    if (!view) return
    const root = document.documentElement
    const links = document.querySelectorAll<HTMLElement>('.story-article a')
    root.dataset.storyMode = view
    if (view === 'flight') links.forEach((link) => { link.tabIndex = -1 })
    const followTimelineLink = () => {
      const target = timelineTarget(storySlug(window.location.hash))
      if (target) target.scrollIntoView({ behavior: 'instant' })
      else if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
    }
    if (view === 'timeline') {
      followTimelineLink()
      window.addEventListener('hashchange', followTimelineLink)
    }
    return () => {
      window.removeEventListener('hashchange', followTimelineLink)
      delete root.dataset.storyMode
      links.forEach((link) => link.removeAttribute('tabindex'))
    }
  }, [view])

  const choose = useCallback((next: StoryView) => {
    const linkedSlug = storySlug(window.location.hash)
    const slug = view === 'timeline' ? currentTimelineSlug()
      : view === 'flight' && !document.querySelector('.story-loader[aria-label="Loading the journey"]') ? currentFlightSlug()
      : linkedSlug
    replaceStoryLocation(slug, next)
    storeView(next)
    setView(next)
    if (next !== 'timeline') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [view])

  // Not stored: the failure may not happen next time.
  const fallFromFlight = useCallback(() => {
    setCanFly(false)
    setView('calm')
    window.scrollTo(0, 0)
  }, [])
  const fallFromCalm = useCallback(() => setView('timeline'), [])

  if (!view || !environment) return <LoaderView progress={0.05} />

  if (view === 'flight') {
    return (
      <StoryBoundary key="flight" onFail={fallFromFlight}>
        <CosmicJourney3D environment={environment} onAbandon={fallFromFlight} />
        {!capture.hideUi && (
          <button type="button" className={VIEW_BUTTON} onClick={() => choose('calm')}>Reduce effects</button>
        )}
      </StoryBoundary>
    )
  }

  return (
    <>
      {controls && createPortal(
        <>
          {view === 'timeline' && (
            <button type="button" className="glass min-h-10 rounded-full px-2 text-xs leading-tight sm:px-3" onClick={() => choose('calm')}>
              One beat at a time
            </button>
          )}
          <GlobalAudioButton inline />
        </>,
        controls,
      )}
      {view === 'calm' && (
        <StoryBoundary key="calm" onFail={fallFromCalm}>
          <CalmStory canFly={canFly} onFlight={() => choose('flight')} onTimeline={() => choose('timeline')} />
        </StoryBoundary>
      )}
    </>
  )
}
