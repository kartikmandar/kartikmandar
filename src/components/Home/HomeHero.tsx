import Link from 'next/link'
import { MaskedLines } from '@/components/motion'
import { HeroLoop } from './HeroLoop'
import { StoryPortal } from './StoryPortal'

const POSITIONING = ['MSc Astrophysics @ Catania', 'HERA / 21-cm', 'X-ray binaries', 'AI engineering']

export function HomeHero() {
  return (
    <section data-home-hero="" className="relative flex min-h-svh flex-col justify-end overflow-hidden px-5 pb-10 pt-28 md:px-10 md:pb-14">
      <HeroLoop />
      <div aria-hidden className="hero-shade pointer-events-none absolute inset-0" />

      <div className="relative hero-intro">
        <p className="mono-label mb-5 text-ember">Searching for Signals</p>
        <MaskedLines as="h1" className="font-display text-display-2xl tracking-[-0.02em] text-foreground">
          Kartik Mandar
        </MaskedLines>
        <div>
          <p className="mono-label mt-6 flex max-w-3xl flex-wrap gap-x-2 leading-relaxed text-foreground/85">
            {POSITIONING.map((item, index) => (
              <span key={item} className="whitespace-nowrap">{item}{index < POSITIONING.length - 1 && ' ·'}</span>
            ))}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <div className="basis-full md:basis-auto">
              <StoryPortal />
            </div>
            <Link href="#work" className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hero-link">
              View projects
            </Link>
            <Link href="/publications" className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hero-link">
              Read papers
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
