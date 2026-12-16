import * as THREE from 'three'

// Portraits of the six mayor bears, drawn from the game's own models.
//
// The models were exported from the game as a list of parts: each part has a
// size, a colour, a shape and a position-and-rotation. Here each bear is
// rebuilt from its parts, photographed once with an off-screen 3D renderer,
// and kept as an ordinary image, so the page does not need a live 3D scene
// per candidate.

interface PartSpec {
  s: [number, number, number] // size
  c: number[] // position (3 numbers) then rotation (9 numbers), as Roblox stores them
  k: string // colour, as hex
  h?: 'Ball' | 'Cylinder' // shape, when it is not a block
  t?: number // transparency, when it is see-through
}

function buildBear(parts: PartSpec[]) {
  const bear = new THREE.Group()
  for (const part of parts) {
    const [sx, sy, sz] = part.s
    let geometry: THREE.BufferGeometry
    if (part.h === 'Ball') {
      geometry = new THREE.SphereGeometry(Math.min(sx, sy, sz) / 2, 16, 12)
    } else if (part.h === 'Cylinder') {
      // Roblox cylinders lie along their X axis; Three.js ones stand along Y.
      geometry = new THREE.CylinderGeometry(Math.min(sy, sz) / 2, Math.min(sy, sz) / 2, sx, 20).rotateZ(Math.PI / 2)
    } else {
      geometry = new THREE.BoxGeometry(sx, sy, sz)
    }
    const material = new THREE.MeshLambertMaterial({
      color: new THREE.Color(`#${part.k}`),
      transparent: part.t !== undefined,
      opacity: 1 - (part.t ?? 0),
    })
    const mesh = new THREE.Mesh(geometry, material)
    const [x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22] = part.c
    mesh.matrixAutoUpdate = false
    mesh.matrix.set(r00, r01, r02, x, r10, r11, r12, y, r20, r21, r22, z, 0, 0, 0, 1)
    bear.add(mesh)
  }
  return bear
}

let cache: Promise<Record<string, string>> | null = null

// Returns one picture (as an image address) per mayor id. Runs only once.
export function loadPortraits() {
  cache ??= (async () => {
    const response = await fetch('/models/mayors.json')
    const models = (await response.json()) as Record<string, PartSpec[]>

    const size = 240
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setSize(size, size)
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b9a0, 2.1))
    const sun = new THREE.DirectionalLight(0xfff2d6, 1.8)
    sun.position.set(-6, 10, -12)
    scene.add(sun)
    // The bears face -Z, so the camera stands on that side, a little off-centre.
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
    camera.position.set(-3.4, 6.6, -12.5)
    camera.lookAt(0, 5.5, 0)

    const portraits: Record<string, string> = {}
    for (const [id, parts] of Object.entries(models)) {
      const bear = buildBear(parts)
      scene.add(bear)
      renderer.render(scene, camera)
      portraits[id] = renderer.domElement.toDataURL('image/png')
      scene.remove(bear)
      bear.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          object.material.dispose()
        }
      })
    }
    renderer.dispose()
    renderer.forceContextLoss() // hand the graphics context back to the browser
    return portraits
  })()
  return cache
}
