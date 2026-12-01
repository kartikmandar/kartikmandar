import { NARRATIVE } from './narrative'
import { OPENING_STILLS, openingSlugAt } from './openingStills'
import { END_AT } from './overlayView'
import { pathForMass, starStore } from './starChoice'
import { journeyFrame } from './store'
import { slugFor } from './storyView'

export function currentFlightSlug(): string {
  const frame = journeyFrame
  if (frame.flight <= 0) return openingSlugAt(frame.raw, pathForMass(starStore.getState().mass))
  const beat = NARRATIVE[frame.activeIndex]!
  if (frame.activeIndex === NARRATIVE.length - 1 && (frame.local[frame.activeIndex] ?? 0) >= END_AT) {
    return 'lets-talk'
  }
  return slugFor(beat.id)
}

export function timelineTarget(slug: string): HTMLElement | null {
  if (!slug) return null
  return document.getElementById(`timeline-${slug}`) ??
    (OPENING_STILLS.some((still) => still.name === slug) ? document.getElementById('timeline-opening') : null)
}

/** The chapter at the reading position below the site header. */
export function currentTimelineSlug(): string {
  const readingLine = 88
  let slug = ''
  for (const section of document.querySelectorAll<HTMLElement>('.story-article [id^="timeline-"]')) {
    const bounds = section.getBoundingClientRect()
    if (bounds.top > readingLine) break
    if (section.tagName === 'SECTION' || bounds.bottom > readingLine) {
      slug = section.id.slice('timeline-'.length)
    }
  }
  return slug
}
