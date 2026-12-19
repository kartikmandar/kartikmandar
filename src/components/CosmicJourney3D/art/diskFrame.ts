// src/components/CosmicJourney3D/art/diskFrame.ts
import * as THREE from 'three'

/**
 * World → accretion-disk frame used by the black hole shader (disk plane is y = 0).
 * At collapse the orbiting camera looks down from above the +Z side.
 * Offset that elevation to see the far side lensed above the shadow.
 */
export function diskFrame(out: THREE.Matrix3): THREE.Matrix3 {
  const tilt = new THREE.Matrix4()
    .makeRotationZ(0.18)
    .multiply(new THREE.Matrix4().makeRotationX(-0.38))
  return out.setFromMatrix4(tilt.invert())
}
