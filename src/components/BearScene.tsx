import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { buildBear } from '../three/buildBear'
import { growthFor } from '../three/growth'
import type { HatId } from '../types'

interface Props {
  weightLb: number // the bear's weight; the game's growth table turns this into a size
  feedCount: number // goes up by one each time the bear should be thrown a salmon
  hat: HatId
}

// A 3D scene drawn with Three.js using the game's own models: the bear (built
// from the game's part spec), pink salmon, the capybara pet and wearable hats.
//
// Three.js is not a React library, so this component is the bridge:
//   - useRef holds the <div> that Three.js draws into
//   - one useEffect builds the scene once and tears it down on exit
//   - refs carry the latest props into the animation loop without rebuilding
export function BearScene({ weightLb, feedCount, hat }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const weightRef = useRef(weightLb)
  const feedRef = useRef(feedCount)
  const hatRef = useRef(hat)

  useEffect(() => {
    weightRef.current = weightLb
    feedRef.current = feedCount
    hatRef.current = hat
  }, [weightLb, feedCount, hat])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let disposed = false

    // --- Scene, camera, renderer, lights ---
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8fd16a, 1.7))
    const sun = new THREE.DirectionalLight(0xfff2d6, 2.2)
    sun.position.set(10, 20, 12)
    scene.add(sun)

    const box = (w: number, h: number, d: number, color: number) =>
      new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }))

    // --- River, grassy bank, pine trees, clouds ---
    const water = box(140, 0.6, 60, 0x49c2ea)
    water.position.set(0, -0.3, 8)
    scene.add(water)
    const bank = box(140, 2, 30, 0x86cf62)
    bank.position.set(0, 0.2, -26)
    scene.add(bank)
    for (const [x, tall] of [[-34, 9], [-25, 12], [-17, 8], [16, 11], [24, 8], [33, 12]]) {
      const trunk = box(1.2, 3, 1.2, 0x8a5a2b)
      trunk.position.set(x, 2.6, -17)
      scene.add(trunk)
      // Three stacked blocks, each smaller than the last, make a blocky pine.
      for (let level = 0; level < 3; level++) {
        const leaves = box(5.4 - level * 1.5, tall / 3, 5.4 - level * 1.5, level % 2 ? 0x3f9b57 : 0x35874b)
        leaves.position.set(x, 4 + (level + 0.5) * (tall / 3), -17)
        scene.add(leaves)
      }
    }
    const clouds = [-30, -4, 22].map((x, index) => {
      const cloud = new THREE.Group()
      const a = box(9, 2, 3, 0xffffff)
      const b = box(5, 2, 3, 0xffffff)
      b.position.set(1, 1.8, 0)
      cloud.add(a, b)
      cloud.position.set(x, 19 + index * 2, -30)
      scene.add(cloud)
      return cloud
    })

    // --- The bear, from the game's spec. It faces -Z, so turn it towards the camera. ---
    const bear = buildBear()
    const bearTurn = Math.PI + 0.75
    bear.root.rotation.y = bearTurn
    scene.add(bear.root)

    // --- Models exported from the game, loaded from /models ---
    const loader = new GLTFLoader()
    const load = (name: string) =>
      new Promise<THREE.Group>((resolve, reject) =>
        loader.load(
          `/models/${name}.glb`,
          (gltf) => {
            // The files mark every surface as metal, which renders nearly black
            // here, so each one is swapped for the flat material the bear uses.
            // Their colours are everyday screen colours (sRGB) stored without
            // saying so; reading them as sRGB gives the game's true colours.
            gltf.scene.traverse((object) => {
              if (object instanceof THREE.Mesh) {
                const old = (object.material as THREE.MeshStandardMaterial).color
                const color = new THREE.Color().setRGB(old.r, old.g, old.b, THREE.SRGBColorSpace)
                object.material = new THREE.MeshLambertMaterial({ color })
              }
            })
            resolve(gltf.scene)
          },
          undefined,
          reject,
        ),
      )

    const jumpers: { fish: THREE.Object3D; offset: number; lane: number }[] = []
    let snack: THREE.Object3D | null = null
    let pet: THREE.Object3D | null = null

    load('PinkSalmon').then((salmon) => {
      if (disposed) return
      salmon.scale.setScalar(0.45)
      for (let i = 0; i < 3; i++) {
        const fish = salmon.clone()
        scene.add(fish)
        jumpers.push({ fish, offset: i * 1.3, lane: [-7, 6, 10][i] })
      }
      snack = salmon.clone()
      snack.visible = false
      scene.add(snack)
    })
    load('Capybara').then((capybara) => {
      if (disposed) return
      capybara.scale.setScalar(0.8)
      pet = capybara
      scene.add(capybara)
    })

    // --- Hats: load the chosen one and attach it to a marker on the bear's head ---
    let wornHat: THREE.Object3D | null = null
    let wornHatId: HatId = 'none'
    const wearHat = (id: HatId) => {
      wornHatId = id
      if (wornHat) wornHat.removeFromParent()
      wornHat = null
      if (id === 'none') return
      load(id).then((model) => {
        if (disposed || wornHatId !== id) return // the user picked another hat meanwhile
        bear.hatAnchor.add(model)
        wornHat = model
      })
    }
    wearHat(hatRef.current)

    // --- Keep the canvas the same size as its container ---
    const resize = () => {
      const { clientWidth, clientHeight } = container
      renderer.setSize(clientWidth, clientHeight)
      camera.aspect = clientWidth / clientHeight
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    // --- Animation loop: runs about 60 times a second ---
    const clock = new THREE.Clock()
    let frameId = 0
    let shownWeight = weightRef.current
    let lastFeed = feedRef.current
    // The salmon throw. `pending` counts throws waiting their turn, so pressing
    // Add several times quickly feeds the bear several times in a row.
    let pending = 0
    let flight = 1 // 0 to 1 while a salmon is in the air; 1 means none
    let gulp = 0 // 1 at the moment of the bite, fading back to 0
    const mouthPoint = new THREE.Vector3()
    const launchPoint = new THREE.Vector3()

    // Water splash: a handful of small cubes that fly up and fall back.
    const droplets = Array.from({ length: 14 }, () => {
      const drop = box(0.35, 0.35, 0.35, 0xdff6ff)
      drop.visible = false
      scene.add(drop)
      return { drop, velocity: new THREE.Vector3(), life: 0 }
    })
    const splash = (at: THREE.Vector3, power: number) => {
      droplets.forEach((d) => {
        d.drop.position.copy(at)
        d.velocity.set((Math.random() - 0.5) * 7, (3 + Math.random() * 6) * power, (Math.random() - 0.5) * 7)
        d.life = 1
        d.drop.visible = true
      })
    }

    const animate = () => {
      const delta = Math.min(clock.getDelta(), 0.05) // seconds since the last frame
      const t = clock.elapsedTime

      // Grow smoothly: ease the displayed weight towards the real one.
      shownWeight += (weightRef.current - shownWeight) * 0.06
      const { scale, fat } = growthFor(shownWeight)
      bear.setGrowth(scale, fat)

      // Idle motion: breathing, a slow look-around and a wagging head.
      bear.root.rotation.y = bearTurn + Math.sin(t * 0.5) * 0.12

      // Pull the camera back as the bear gets bigger so it always fits.
      const narrow = camera.aspect < 1.5
      const distance = (narrow ? 27 : 19) * (0.6 + scale * 0.4)
      camera.position.set(distance * 0.45, 4.5 + scale * 2, distance)
      // Wide screens: look a little left so the bear sits right of the title.
      // Narrow screens: look above the bear so it sits below the title.
      camera.lookAt(narrow ? 0 : -3.5, (narrow ? 5 : 2.6) * scale, 0)

      // A new hat was picked.
      if (hatRef.current !== wornHatId) wearHat(hatRef.current)

      // New throws requested since the last frame join the queue.
      if (feedRef.current !== lastFeed) {
        if (feedRef.current > lastFeed) pending += feedRef.current - lastFeed
        lastFeed = feedRef.current
      }
      // Start the next throw: the salmon leaps from a random spot in the river.
      if (snack && flight === 1 && pending > 0) {
        pending -= 1
        flight = 0
        launchPoint.set(9 + Math.random() * 9, -0.5, 6 + Math.random() * 8)
        splash(launchPoint, 1)
      }
      if (snack && flight < 1) {
        flight = Math.min(1, flight + delta / 0.95) // the whole flight takes just under a second
        bear.mouth.getWorldPosition(mouthPoint)

        // Ease-out makes the fish fast off the water and slower into the mouth.
        const eased = 1 - Math.pow(1 - flight, 2)
        const before = snack.position.clone()
        snack.visible = true
        snack.position.lerpVectors(launchPoint, mouthPoint, eased)
        snack.position.y += Math.sin(eased * Math.PI) * (7 + scale * 2)

        // Point the fish along its path, with a wriggle, and shrink it into the mouth.
        const heading = snack.position.clone().sub(before)
        if (heading.lengthSq() > 0.0001) {
          snack.rotation.z = Math.atan2(heading.y, Math.hypot(heading.x, heading.z)) + Math.sin(t * 30) * 0.25
          snack.rotation.y = Math.atan2(-heading.z, heading.x)
        }
        snack.scale.setScalar(0.45 * (1 - Math.max(0, flight - 0.75) * 2.4))

        if (flight === 1) {
          snack.visible = false
          gulp = 1
          splash(mouthPoint, 0.45) // crumbs fly from the bite
        }
      }

      // The bear watches the fish: head tips back and the jaw opens as it nears.
      const anticipation = flight < 1 ? Math.sin(flight * Math.PI * 0.5) : 0
      gulp *= Math.pow(0.02, delta) // fades over about a second
      bear.head.rotation.z = Math.sin(t * 1.3) * 0.05 + anticipation * 0.45 - gulp * 0.5
      bear.mouth.position.y -= (anticipation * 0.55 + gulp * 0.1) * scale
      // The bite: a quick squash, then a wobble as the bear swallows.
      const wobble = gulp * Math.sin(gulp * 18) * 0.06
      bear.root.scale.set(1 + gulp * 0.05 - wobble, 1 + Math.sin(t * 2) * 0.012 - gulp * 0.07 + wobble, 1 + gulp * 0.05 - wobble)

      droplets.forEach((d) => {
        if (d.life <= 0) return
        d.life -= delta * 1.3
        d.velocity.y -= 22 * delta // gravity
        d.drop.position.addScaledVector(d.velocity, delta)
        d.drop.scale.setScalar(Math.max(0.01, d.life))
        if (d.life <= 0 || d.drop.position.y < -1) d.drop.visible = false
      })

      jumpers.forEach(({ fish, offset, lane }) => {
        const phase = ((t * 0.4 + offset) % 2.6) / 2.6 // 0 to 1, then repeats
        fish.position.set(-30 + phase * 60, Math.sin(phase * Math.PI) * 7 - 2, lane)
        fish.rotation.z = Math.cos(phase * Math.PI) * 0.9
      })
      if (pet) {
        // The capybara waddles beside the bear, keeping clear as the bear grows.
        pet.position.set(-6 - scale * 2.5, Math.abs(Math.sin(t * 3)) * 0.25, 4)
        pet.rotation.y = Math.sin(t * 0.8) * 0.3 + 0.9
      }
      clouds.forEach((cloud, index) => {
        cloud.position.x = ((cloud.position.x + 0.012 * (index + 1) + 60) % 120) - 60
      })
      water.position.y = -0.3 + Math.sin(t * 1.5) * 0.05

      renderer.render(scene, camera)
      frameId = requestAnimationFrame(animate)
    }
    animate()

    // --- Cleanup: runs when the component is removed from the page ---
    return () => {
      disposed = true
      cancelAnimationFrame(frameId)
      observer.disconnect()
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="bear-scene"
      role="img"
      aria-label="The game's bear in a river. It eats a salmon and grows as the revenue estimate rises."
    />
  )
}
