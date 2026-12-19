'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { cn } from '@/utilities/ui'

const BASE = '/media/home/blackhole-'
const PORTRAIT = '(orientation: portrait)'

/** One shared transform keeps the first-frame poster and moving image registered. */
export function HeroLoop({ className }: { className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = videoRef.current
    const layer = video?.parentElement
    if (!video || !layer) return

    const portrait = matchMedia(PORTRAIT)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection
    let visible = false
    let active = false
    let raf = 0
    let last = 0
    let x = 0, y = 0, z = 0
    let aimX = 0, aimY = 0
    const move = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60
      last = now
      const scroll = Math.min(1, Math.max(0, window.scrollY / window.innerHeight))
      const weight = 1 - Math.exp(-6 * dt)
      x += (aimX - x) * weight
      y += (aimY - y) * weight
      z += (scroll - z) * (1 - Math.exp(-13 * dt))
      layer.style.transform = `translate3d(${x}%,${y + z * 6}%,0) scale(${1.024 + z * 0.085})`
      const moving = Math.abs(x - aimX) + Math.abs(y - aimY) + Math.abs(scroll - z) > 0.0005
      raf = moving ? requestAnimationFrame(move) : 0
      if (!moving) last = 0
    }
    const schedule = () => {
      if (active && !raf) raf = requestAnimationFrame(move)
    }
    const aim = (e?: PointerEvent) => {
      if (!active || e?.pointerType === 'touch') return
      aimX = e ? (0.5 - e.clientX / innerWidth) * 1.4 : 0
      aimY = e ? (0.5 - e.clientY / innerHeight) * 1.6 : 0
      schedule()
    }
    const reset = () => aim()
    const sync = () => {
      const still = reduced.matches || connection?.saveData
      const src = BASE + (portrait.matches ? 'loop-portrait.mp4' : 'loop.mp4')
      active = visible && !document.hidden && !still
      if (still || video.getAttribute('src') !== src) {
        video.style.opacity = '0'
        if (video.hasAttribute('src')) {
          video.pause()
          video.removeAttribute('src')
          video.load()
        }
      }
      if (active) {
        if (!video.hasAttribute('src')) video.src = src
        video.play().catch(() => {}) // The poster stays visible if autoplay is blocked.
        schedule()
      } else {
        video.pause()
        cancelAnimationFrame(raf)
        raf = last = 0
        if (still) {
          x = y = z = aimX = aimY = 0
          layer.style.transform = ''
        }
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      sync()
    })
    observer.observe(layer)
    window.addEventListener('pointermove', aim, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('visibilitychange', sync)
    portrait.addEventListener('change', sync)
    reduced.addEventListener('change', sync)
    connection?.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      window.removeEventListener('pointermove', aim)
      document.documentElement.removeEventListener('pointerleave', reset)
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('visibilitychange', sync)
      portrait.removeEventListener('change', sync)
      reduced.removeEventListener('change', sync)
      connection?.removeEventListener('change', sync)
      cancelAnimationFrame(raf)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [])

  const framing = 'object-cover object-[65.6%_42.3%] portrait:object-[51%_34.8%]'
  return (
    <div aria-hidden className={cn('absolute inset-0 pointer-events-none motion-safe:transform-[scale(1.024)]', className)}>
      <picture>
        <source media={PORTRAIT} srcSet={BASE + 'poster-portrait.avif'} />
        <Image src={BASE + 'poster.avif'} alt="" fill loading="eager" fetchPriority="high" unoptimized className={framing} />
      </picture>
      <video
        ref={videoRef}
        muted loop playsInline preload="none"
        onPlaying={({ currentTarget }) => { currentTarget.style.opacity = '1' }}
        onError={({ currentTarget }) => { currentTarget.style.opacity = '0' }}
        className={cn('absolute inset-0 size-full opacity-0 motion-safe:transition-opacity duration-700', framing)}
      />
    </div>
  )
}
