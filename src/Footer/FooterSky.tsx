'use client'

import { useEffect, useRef } from 'react'

/** The footer's twinkling stars and meteors. The meteors only fly while the footer is on screen. */
export function FooterSky() {
  const starsContainerRef = useRef<HTMLDivElement>(null)
  const shootingStarsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = starsContainerRef.current
    if (!container) return
    const starCount = 150

    container.innerHTML = ''

    for (let i = 0; i < starCount; i++) {
      const star = document.createElement('div')
      star.className = 'star'

      // Most stars are unresolved, with a handful of brighter points.
      const size = 0.8 + Math.random() ** 4 * 1.65
      star.style.width = `${size}px`
      star.style.height = `${size}px`

      star.style.left = `${Math.random() * 100}%`
      star.style.top = `${Math.random() * 100}%`

      star.style.setProperty('--duration', `${Math.random() * 5 + 4}s`)
      star.style.animationDelay = `${-Math.random() * 8}s`

      container.appendChild(star)
    }
  }, [])

  useEffect(() => {
    const container = shootingStarsRef.current
    if (!container) return
    // Respect reduced motion: the static starfield stays, the meteors don't fly.
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stars = starsContainerRef.current

    // Every pending timer is tracked so leaving the screen or unmounting stops the loop.
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const later = (callback: () => void, delayMs: number) => {
      const id = setTimeout(() => {
        timers.delete(id)
        callback()
      }, delayMs)
      timers.add(id)
    }
    const stopLoop = () => {
      for (const id of timers) clearTimeout(id)
      timers.clear()
      container.innerHTML = ''
    }

    function createShootingStar() {
      if (!container) return
      const shootingStar = document.createElement('div')
      shootingStar.className = 'shooting-star'

      const angle = 18 + Math.random() * 26
      const length = 65 + Math.random() * 96
      const duration = 0.62 + Math.random() * 0.52
      shootingStar.style.left = `${45 + Math.random() * 55}%`
      shootingStar.style.top = `${Math.random() * 53}%`
      shootingStar.style.width = `${length}px`
      shootingStar.style.setProperty('--tilt', `-${angle}deg`)
      shootingStar.style.setProperty('--flight', `-${duration * 460}px`)
      shootingStar.style.animationDuration = `${duration}s`

      container.appendChild(shootingStar)
      later(() => shootingStar.remove(), duration * 1000)
    }

    function shootingStarLoop() {
      createShootingStar()
      later(shootingStarLoop, Math.random() * 4800 + 3000)
    }

    let visible = false
    const sync = () => {
      stopLoop()
      const running = visible && !document.hidden && !motion.matches
      if (stars) stars.dataset.running = String(running)
      if (running) later(shootingStarLoop, 480)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      sync()
    })
    observer.observe(container)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)

    return () => {
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      observer.disconnect()
      stopLoop()
    }
  }, [])

  return (
    <>
      <div className="stars-container" ref={starsContainerRef}></div>
      <div className="shooting-stars-container" ref={shootingStarsRef}></div>
    </>
  )
}
