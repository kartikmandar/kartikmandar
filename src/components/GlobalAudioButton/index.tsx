'use client'

import React from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { cn } from '@/utilities/ui'
import { useAudio } from '@/providers/Audio'

export function GlobalAudioButton({ inline = false }: { inline?: boolean }) {
  const { isPlaying, toggleAudio } = useAudio()

  return (
    <div className={inline ? 'shrink-0' : 'global-audio-floating fixed right-7 bottom-7 z-[var(--z-floating)]'}>
      <button
        onClick={toggleAudio}
        aria-label={isPlaying ? 'Mute sound' : 'Play sound'}
        className={cn(
          'glass group relative flex items-center justify-center rounded-[20px] text-white/90 shadow-2xl transition-[transform,color,background-color] duration-300 ease-out-expo hover:-translate-y-1 hover:scale-[1.02] hover:text-white',
          inline ? 'size-10' : 'size-12',
        )}
      >
        {isPlaying ? <Volume2 size={24} strokeWidth={2.2} /> : <VolumeX size={24} strokeWidth={2.2} />}
      </button>
    </div>
  )
}
