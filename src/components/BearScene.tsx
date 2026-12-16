import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { buildBear } from '../three/buildBear'
import { growthFor, stageFor } from '../three/growth'
import type { HatId } from '../types'

interface Props {
  weightLb: number // the bear's weight; the game's growth table turns this into a size
  feedCount: number // goes up by one each time the bear should be thrown a salmon
  hat: HatId
  onEat: (golden: boolean) => void // called at the moment the bear bites a salmon
}

// A 3D scene drawn with Three.js using the game's own models: the bear (built
// from the game's part spec), pink salmon, the capybara pet and wearable hats.
//
// Three.js is not a React library, so this component is the bridge:
//   - useRef holds the <div> that Three.js draws into
//   - one useEffect builds the scene once and tears it down on exit
//   - refs carry the latest props into the animation loop without rebuilding
export function BearScene({ weightLb, feedCount, hat, onEat }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const weightRef = useRef(weightLb)
  const feedRef = useRef(feedCount)
  const hatRef = useRef(hat)
  const onEatRef = useRef(onEat)

  useEffect(() => {
    weightRef.current = weightLb
    feedRef.current = feedCount
    hatRef.current = hat
    onEatRef.current = onEat
  }, [weightLb, feedCount, hat, onEat])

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

    // Salmon that leap along the river. Clicking one feeds it to the bear.
    // `cycle` counts its leaps; a caught fish stays hidden until its next leap.
    interface Jumper { fish: THREE.Object3D; offset: number; lane: number; golden: boolean; cycle: number; caughtCycle: number }
    const jumpers: Jumper[] = []
    let snack: THREE.Object3D | null = null
    let goldSnack: THREE.Object3D | null = null
    let pet: THREE.Object3D | null = null

    load('PinkSalmon').then((salmon) => {
      if (disposed) return
      salmon.scale.setScalar(0.45)
      // A golden salmon: the same model with every surface painted gold.
      const gold = salmon.clone()
      gold.traverse((object) => {
        if (object instanceof THREE.Mesh) object.material = new THREE.MeshLambertMaterial({ color: 0xffc928, emissive: 0x6b4700 })
      })
      for (let i = 0; i < 3; i++) {
        const fish = salmon.clone()
        scene.add(fish)
        jumpers.push({ fish, offset: i * 1.3, lane: [-7, 6, 10][i], golden: false, cycle: 0, caughtCycle: -1 })
      }
      const rare = gold.clone()
      scene.add(rare)
      jumpers.push({ fish: rare, offset: 0.7, lane: 2, golden: true, cycle: 0, caughtCycle: -1 })

      snack = salmon.clone()
      goldSnack = gold.clone()
      snack.visible = goldSnack.visible = false
      scene.add(snack, goldSnack)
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
    // The salmon throw. `queue` holds throws waiting their turn, so several
    // quick clicks feed the bear several times in a row. `from` is set when a
    // leaping salmon was clicked, so it flies from where it was caught.
    const queue: { from: THREE.Vector3 | null; golden: boolean }[] = []
    let flying: THREE.Object3D | null = null
    let flyingGolden = false
    let flight = 1 // 0 to 1 while a salmon is in the air; 1 means none
    let lastStage = stageFor(weightRef.current).index
    let gulp = 0 // 1 at the moment of the bite, fading back to 0
    const mouthPoint = new THREE.Vector3()
    const launchPoint = new THREE.Vector3()

    // Particles: small cubes that fly up and fall back. One set is the water
    // splash, the other is confetti for when the bear reaches a new stage.
    const makeParticles = (count: number, colors: number[], size: number, fade: number) =>
      Array.from({ length: count }, (_, i) => {
        const drop = box(size, size, size, colors[i % colors.length])
        drop.visible = false
        scene.add(drop)
        return { drop, velocity: new THREE.Vector3(), life: 0, fade }
      })
    const droplets = makeParticles(14, [0xdff6ff], 0.35, 1.3)
    const confetti = makeParticles(36, [0xffd23c, 0xff8fa0, 0x4cc46a, 0x49c2ea, 0xffffff], 0.45, 0.7)
    const burst = (particles: typeof droplets, at: THREE.Vector3, power: number, spread = 7) => {
      particles.forEach((d) => {
        d.drop.position.copy(at)
        d.velocity.set((Math.random() - 0.5) * spread, (3 + Math.random() * 6) * power, (Math.random() - 0.5) * spread)
        d.life = 1
        d.drop.visible = true
      })
    }
    const splash = (at: THREE.Vector3, power: number) => burst(droplets, at, power)

    // --- Catching fish: a click on the scene is turned into a ray from the
    // camera, and a leaping salmon close enough to that ray is caught. ---
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const fishUnder = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      return jumpers.find((j) => j.fish.visible && j.fish.position.y > -0.5 && raycaster.ray.distanceToPoint(j.fish.position) < 2.6)
    }
    const onPointerDown = (event: PointerEvent) => {
      const caught = fishUnder(event)
      if (!caught) return
      caught.caughtCycle = caught.cycle
      caught.fish.visible = false
      queue.push({ from: caught.fish.position.clone(), golden: caught.golden })
    }
    const onPointerMove = (event: PointerEvent) => {
      renderer.domElement.style.cursor = fishUnder(event) ? 'pointer' : ''
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)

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

      // New throws requested since the last frame join the queue. About one in
      // eight is a golden salmon.
      if (feedRef.current !== lastFeed) {
        for (let i = lastFeed; i < feedRef.current; i++) queue.push({ from: null, golden: Math.random() < 0.12 })
        lastFeed = feedRef.current
      }
      // Start the next throw: from where the fish was caught, or else from a
      // random spot in the river.
      if (snack && goldSnack && flight === 1 && queue.length > 0) {
        const next = queue.shift()!
        flying = next.golden ? goldSnack : snack
        flyingGolden = next.golden
        flight = 0
        if (next.from) launchPoint.copy(next.from)
        else launchPoint.set(9 + Math.random() * 9, -0.5, 6 + Math.random() * 8)
        splash(launchPoint, 1)
      }
      if (flying && flight < 1) {
        const snack = flying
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
          onEatRef.current(flyingGolden)
        }
      }

      // The bear watches the fish: head tips back and the jaw opens as it nears.
      const anticipation = flight < 1 ? Math.sin(flight * Math.PI * 0.5) : 0
      gulp *= Math.pow(0.02, delta) // fades over about a second
      bear.head.rotation.z = Math.sin(t * 1.3) * 0.05 + anticipation * 0.3 - gulp * 0.18
      // After the bite the bear chews: the mouth snaps open and shut a few
      // times, each one smaller, with a little hop. The whole bear is scaled
      // evenly so no part of the face is stretched out of shape.
      const chew = gulp * Math.abs(Math.sin(gulp * 16))
      bear.setMouthOpen(Math.max(anticipation, chew * 0.6))
      bear.root.scale.setScalar(1 + chew * 0.035)
      bear.root.position.y += chew * 0.35 * scale

      // Reaching a new growth stage sets off confetti above the bear.
      const stage = stageFor(weightRef.current).index
      if (stage > lastStage) {
        burst(confetti, new THREE.Vector3(0, bear.root.position.y + 3 * scale, 0), 1.5, 14)
      }
      lastStage = stage

      ;[...droplets, ...confetti].forEach((d) => {
        if (d.life <= 0) return
        d.life -= delta * d.fade
        d.velocity.y -= 22 * delta // gravity
        d.drop.position.addScaledVector(d.velocity, delta)
        d.drop.scale.setScalar(Math.max(0.01, d.life))
        if (d.life <= 0 || d.drop.position.y < -1) d.drop.visible = false
      })

      jumpers.forEach((jumper) => {
        const { fish, offset, lane, golden } = jumper
        const progress = (t * 0.4 + offset) / 2.6
        jumper.cycle = Math.floor(progress)
        const phase = progress - jumper.cycle // 0 to 1, then repeats
        fish.position.set(-30 + phase * 60, Math.sin(phase * Math.PI) * 7 - 2, lane)
        fish.rotation.z = Math.cos(phase * Math.PI) * 0.9
        // A caught fish is gone until its next leap. The golden one is rare:
        // it only shows up on every third leap.
        fish.visible = jumper.cycle !== jumper.caughtCycle && (!golden || jumper.cycle % 3 === 0)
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="bear-scene"
      role="img"
      aria-label="The game's bear in a river. Salmon leap past; clicking one feeds it to the bear, which grows as it eats."
    />
  )
}
