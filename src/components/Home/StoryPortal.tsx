'use client'

import { useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Magnetic } from '@/components/motion'
import { EASE_IN_OUT } from '@/lib/motion'

const STORY_URL = '/my-story'
const WIPE_SECONDS = 0.6

/**
 * "Enter the story": a photon-ring link. Clicking it opens a dark circle from
 * the pointer that fills the screen, then navigates. Modified clicks and
 * reduced motion take the plain link.
 */
export function StoryPortal() {
  const router = useRouter()
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null)

  const enter = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    setOrigin(event.detail ? { x: event.clientX, y: event.clientY } : { x: rect.left + 28, y: rect.top + rect.height / 2 })
  }

  return (
    <>
      <Magnetic>
        <Link href={STORY_URL} onClick={enter} className="group inline-flex min-h-14 items-center gap-4 rounded-full pr-2 text-foreground">
          <span aria-hidden className="relative grid size-14 place-items-center">
            <span className="absolute inset-0 motion-safe:animate-[spin_9s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,var(--ember),transparent_35%,var(--ember)_70%,transparent)] opacity-90 blur-[1px] transition-[scale,box-shadow] duration-500 motion-safe:group-hover:scale-110 group-hover:shadow-[0_0_26px_#ff97384a]" />
            <span className="absolute inset-[3px] rounded-full bg-background-deep" />
            <span className="relative size-1.5 rounded-full bg-ember transition-transform duration-500 shadow-[0_0_10px_var(--ember)] motion-safe:group-hover:scale-[2.5]" />
          </span>
          <span className="font-display text-2xl italic md:text-3xl">Enter the story</span>
        </Link>
      </Magnetic>
      {origin && (
        <motion.div
          aria-hidden
          className="fixed inset-0 z-[var(--z-menu)] bg-background-deep"
          initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
          animate={{ clipPath: `circle(150vmax at ${origin.x}px ${origin.y}px)` }}
          transition={{ duration: WIPE_SECONDS, ease: EASE_IN_OUT }}
          onAnimationComplete={() => router.push(STORY_URL)}
        />
      )}
    </>
  )
}
