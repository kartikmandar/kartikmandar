// src/components/CosmicJourney3D/Environment.tsx
'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Stars } from '@react-three/drei'
import { EffectComposer, Bloom, Noise, SMAA, ToneMapping } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import type { QualityTier } from './types'
import { PALETTE } from './art/palette'
import { getGlowTexture } from './art/materials'
import { journeyFrame } from './store'
import { NEBULA_ANCHOR, STATION_SPACING } from './beatsMeta'
import { pathProgress, skyDensity } from './pathStage'
import { handoffFogClear } from './openingScroll'
import { pathForMass, starStore } from './starChoice'

// Nebula field reaches a little beyond the end of the flight.
const NEBULA_DEPTH = Math.abs(NEBULA_ANCHOR.position[2]) + 80

/** The flight's fog density. */
const FLIGHT_FOG = 0.045
/** Fog over the opening, dense enough that the first station (26 units ahead) is fully hidden. */
const OPENING_FOG = 0.1

/** Mulberry32 seeded PRNG — deterministic, lint-safe replacement for Math.random(). */
function mulberry32(seed: number): () => number {
  let s = seed
  return () => {
    s += 0x6d2b79f5
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Foreground dust exhibits parallax. It fades before crossing the near plane,
// avoiding the screen-sized flashes of unbounded perspective point sprites.
const dustVertex = /* glsl */ `
  varying vec3 vLight;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float d = max(-mv.z, 0.01);
    vLight = color * smoothstep(3.0, 20.0, d) * (1.0 - smoothstep(190.0, 520.0, d));
    gl_PointSize = clamp(430.0 / d, 1.5, 8.0);
    gl_Position = projectionMatrix * mv;
  }
`
const dustFragment = /* glsl */ `
  varying vec3 vLight;
  uniform sampler2D uGlow;
  void main() {
    gl_FragColor = vec4(vLight, 0.28 * texture2D(uGlow, gl_PointCoord).a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function Environment({ quality, halfFloat }: { quality: QualityTier; halfFloat: boolean }) {
  // The star shell travels with the camera, so it reads as infinitely far away however long the flight.
  const starsRef = useRef<THREE.Group>(null)
  const farStars = useRef<THREE.Points>(null)
  const sky = useRef<THREE.MeshBasicMaterial>(null)
  // Bake the high-frequency dust offline. A missing texture leaves the two
  // live star layers intact and never holds the loader open.
  const small = quality === 'mobile'
  useEffect(() => {
    const material = sky.current
    if (!material) return
    let disposed = false
    const map = new THREE.TextureLoader().load(`/media/home/star-sky${small ? '-small' : ''}.webp`, (texture) => {
      if (disposed) return
      texture.colorSpace = THREE.SRGBColorSpace
      texture.wrapS = THREE.RepeatWrapping
      material.map = texture
      material.needsUpdate = true
    })
    return () => {
      disposed = true
      material.map = null
      map.dispose()
    }
  }, [small])
  const fogRef = useRef<THREE.FogExp2>(null)
  const nebulaRef = useRef<THREE.Points>(null)
  useFrame(({ camera }) => {
    starsRef.current?.position.copy(camera.position)
    // The first stars shine in a nearly empty sky: draw only some of the stars (they are in random order), until the hand-off.
    const f = journeyFrame
    const density = skyDensity(pathForMass(starStore.getState().mass), pathProgress(f.opening), f.handoff)
    if (sky.current) {
      const gain = sky.current.map ? 0.62 * density * density : 0
      const value = f.dt ? THREE.MathUtils.damp(sky.current.color.r, gain, 4, f.dt) : gain
      sky.current.color.setScalar(value)
    }
    const field = farStars.current
    for (const points of [field, nebulaRef.current]) {
      const position = points?.geometry.getAttribute('position')
      if (points && position) points.geometry.setDrawRange(0, density >= 1 ? Infinity : Math.round(position.count * density))
    }
    // The first station emerges out of the fog at the end of the hand-off's night-sky hold, instead of popping in.
    if (fogRef.current) fogRef.current.density = THREE.MathUtils.lerp(OPENING_FOG, FLIGHT_FOG, handoffFogClear(journeyFrame.handoff))
  })

  const glow = useMemo(() => ({ uGlow: { value: getGlowTexture() } }), [])
  const nebula = useMemo(() => {
    const rand = mulberry32(0xdeadbeef) // fixed seed → deterministic nebula
    const positions: number[] = []
    const colors: number[] = []
    const palette = [new THREE.Color('#97bdfa'), new THREE.Color('#ffe1b9'), new THREE.Color('#bfc6dc')]
    // Scaled with the corridor's length, so the nebula keeps its density along the flight.
    const baseCount = quality === 'mobile' ? 600 : quality === 'low' ? 1500 : 4000
    const count = Math.round(baseCount * (STATION_SPACING / 8))
    for (let i = 0; i < count; i++) {
      positions.push((rand() - 0.5) * 400, (rand() - 0.5) * 200, -rand() * NEBULA_DEPTH)
      const c = palette[i % palette.length]!
      const power = 0.15 + 0.85 * rand() ** 3
      colors.push(c.r * power, c.g * power, c.b * power)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return g
  }, [quality])

  // Art bible post stack: bloom only on HDR emissives (> ~1), AgX tone mapping
  // applied once (here, not on the renderer), fine film grain, SMAA in place of
  // MSAA. The vignette is a CSS overlay (index.tsx), so it costs no GPU pass.
  return (
    <>
      <color attach="background" args={[PALETTE.void]} />
      {/* Distance fog matched to the background: stations emerge and dissolve instead of popping. */}
      <fogExp2 ref={fogRef} attach="fog" args={[PALETTE.void, FLIGHT_FOG]} />
      <ambientLight intensity={0.15} />
      <group ref={starsRef}>
        <Stars ref={farStars} radius={300} depth={120} count={quality === 'mobile' ? 1500 : 6000} factor={2.2} fade speed={0.15} />
        <mesh renderOrder={-100}>
          <sphereGeometry args={[650, 64, 32]} />
          <meshBasicMaterial ref={sky} color={0} side={THREE.BackSide} depthWrite={false} fog={false} />
        </mesh>
      </group>
      <points ref={nebulaRef} geometry={nebula}>
        <shaderMaterial
          uniforms={glow}
          vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={dustVertex} fragmentShader={dustFragment}
        />
      </points>
      {quality !== 'mobile' && (
        <EffectComposer multisampling={0} frameBufferType={halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType}>
          <Bloom intensity={quality === 'high' ? 1.1 : 0.7} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.7} />
          <ToneMapping mode={ToneMappingMode.AGX} />
          <SMAA />
          <Noise premultiply opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} />
        </EffectComposer>
      )}
    </>
  )
}
