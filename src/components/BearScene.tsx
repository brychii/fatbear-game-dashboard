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
  onPoke: (kind: 'pet' | 'splash' | 'catch') => void // called when a click lands on the bear, the water or a fish
}

// A 3D scene drawn with Three.js using the game's own models: the bear (built
// from the game's part spec), the Salmon Rapids river it stands in, pink salmon,
// the capybara pet and wearable hats.
//
// Three.js is not a React library, so this component is the bridge:
//   - useRef holds the <div> that Three.js draws into
//   - one useEffect builds the scene once and tears it down on exit
//   - refs carry the latest props into the animation loop without rebuilding
export function BearScene({ weightLb, feedCount, hat, onEat, onPoke }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const weightRef = useRef(weightLb)
  const feedRef = useRef(feedCount)
  const hatRef = useRef(hat)
  const onEatRef = useRef(onEat)
  const onPokeRef = useRef(onPoke)

  useEffect(() => {
    weightRef.current = weightLb
    feedRef.current = feedCount
    hatRef.current = hat
    onEatRef.current = onEat
    onPokeRef.current = onPoke
  }, [weightLb, feedCount, hat, onEat, onPoke])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let disposed = false

    // --- Scene, camera, renderer, lights ---
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 1500)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8fd16a, 1.7))
    const sun = new THREE.DirectionalLight(0xfff2d6, 2.2)
    sun.position.set(10, 20, 12)
    scene.add(sun)

    const box = (w: number, h: number, d: number, color: number) =>
      new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }))

    // --- The world: the game's own Salmon Rapids river (waterfall, rapids,
    // banks and cliffs), exported from the game's files. Its colours are
    // stored per corner of each face rather than as materials. ---
    let foam: THREE.Object3D | null = null // the river's white foam and rapids streaks, animated below
    const world = new GLTFLoader()
    world.load('/models/SalmonRapids.glb', (gltf) => {
      if (disposed) return
      let ground: THREE.Mesh | null = null
      gltf.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        const soft = object.name.startsWith('Soft') // pond ripples and the dirt trail are see-through
        object.material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: soft, opacity: soft ? 0.5 : 1 })
        if (object.name.startsWith('Ground')) ground = object
        if (object.name.startsWith('Foam')) foam = object
        // The stored colours are everyday screen colours (sRGB); convert each
        // one to the linear values Three.js lights with, or they look washed out.
        const colors = object.geometry.getAttribute('color')
        const color = new THREE.Color()
        for (let i = 0; i < colors.count; i++) {
          color.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i), THREE.SRGBColorSpace)
          colors.setXYZ(i, color.r, color.g, color.b)
        }
      })
      scene.add(gltf.scene)

      // Plant pines on the banks. A ray dropped from above each spot finds
      // the height of the ground there, so every tree stands on the terrain.
      if (!ground) return
      const down = new THREE.Raycaster()
      const spots = [[-30, -6, 11], [-37, -18, 14], [-27, -30, 12], [-41, 4, 10], [-33, -44, 15], [28, -10, 12], [35, -24, 15], [30, -38, 11], [40, 2, 13], [45, -50, 16], [-48, -30, 13], [52, -14, 12]]
      for (const [x, z, tall] of spots) {
        down.set(new THREE.Vector3(x, 150, z), new THREE.Vector3(0, -1, 0))
        const hit = down.intersectObject(ground)[0]
        if (hit) scene.add(pine(x, hit.point.y, z, tall))
      }
    })

    // A pine in the game's style: a trunk and four stacked cones.
    const pine = (x: number, y: number, z: number, tall: number) => {
      const tree = new THREE.Group()
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, tall * 0.3, 6), new THREE.MeshLambertMaterial({ color: 0x7a4a2a, flatShading: true }))
      trunk.position.y = tall * 0.15
      tree.add(trunk)
      for (let level = 0; level < 4; level++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(tall * (0.3 - level * 0.055), tall * 0.34, 7),
          new THREE.MeshLambertMaterial({ color: level % 2 ? 0x2f9e6b : 0x278a5c, flatShading: true }),
        )
        cone.position.y = tall * (0.36 + level * 0.19)
        tree.add(cone)
      }
      tree.position.set(x, y - 0.3, z)
      return tree
    }

    const clouds = [-30, -4, 22].map((x, index) => {
      const cloud = new THREE.Group()
      const a = box(36, 8, 12, 0xffffff)
      const b = box(20, 8, 12, 0xffffff)
      b.position.set(4, 7, 0)
      cloud.add(a, b)
      cloud.position.set(x * 3, 105 + index * 6, -260)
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
                object.material = new THREE.MeshLambertMaterial({ color, name: object.material.name })
              }
            })
            resolve(gltf.scene)
          },
          undefined,
          reject,
        ),
      )

    // Salmon behave the way they do in the game: each one swims just under
    // the surface on a wandering course, leaves ripples, and every few
    // seconds leaps forward out of the water in an arc.
    interface Fish {
      model: THREE.Object3D
      golden: boolean
      x: number
      z: number
      heading: number // the direction it is swimming, as an angle
      target: number // the direction it is turning towards
      nextTurn: number
      nextLeap: number
      leap: { start: number; fromX: number; fromZ: number; length: number } | null
      sink: number // 0 at the surface, 1 deep out of sight
      away: boolean // true while it is hiding below (after being caught, or a golden one between visits)
      back: number // when a hidden fish comes back up
      lastRipple: number
    }
    const school: Fish[] = []
    const SURFACE = 0.6 // height of the water where the bear stands
    const LEAP = { length: 7.5, height: 4.2, seconds: 0.85 }
    // Open water: inside the banks and not under the bear.
    const inWater = (x: number, z: number, clear: number) => Math.abs(x) < 16 && z > -19 && z < 9 && Math.hypot(x, z) > clear
    const randomSpot = (clear: number) => {
      for (let tries = 0; tries < 30; tries++) {
        const x = (Math.random() - 0.5) * 32
        const z = -19 + Math.random() * 28
        if (inWater(x, z, clear)) return { x, z }
      }
      return { x: 12, z: 4 }
    }
    let snack: THREE.Object3D | null = null
    let goldSnack: THREE.Object3D | null = null
    let pet: THREE.Object3D | null = null

    load('PinkSalmon').then((salmon) => {
      if (disposed) return
      salmon.scale.setScalar(0.45)
      // A golden salmon: the same model with its body painted gold. The eyes
      // and smile keep their own colours, and each body facet keeps its
      // lighter or darker shade so the fish still has its shape.
      const FACE = new Set(['Material_9', 'Material_110', 'Material_111', 'Material_109', 'Material_108'])
      const gold = salmon.clone()
      gold.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || FACE.has(object.material.name)) return
        const original = (object.material as THREE.MeshLambertMaterial).color
        const brightness = (original.r + original.g + original.b) / 3
        object.material = new THREE.MeshLambertMaterial({
          color: new THREE.Color(0xffc928).multiplyScalar(0.7 + brightness * 0.6),
          emissive: 0x5a3c00,
        })
      })
      for (let i = 0; i < 5; i++) {
        const golden = i === 4
        const model = golden ? gold.clone() : salmon.clone()
        scene.add(model)
        const spot = randomSpot(7)
        const heading = Math.random() * Math.PI * 2
        school.push({
          model, golden, x: spot.x, z: spot.z, heading, target: heading,
          nextTurn: 0, nextLeap: 1.5 + i * 0.9, leap: null,
          sink: golden ? 1 : 0, away: golden, back: golden ? 6 : 0, lastRipple: 0,
        })
      }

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

    // Ripples: flat rings on the water that widen and fade.
    const ripples = Array.from({ length: 18 }, () => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
      )
      ring.rotation.x = -Math.PI / 2
      ring.visible = false
      scene.add(ring)
      return { ring, life: 0, size: 1 }
    })
    let nextRipple = 0
    const ripple = (x: number, z: number, size: number) => {
      const r = ripples[nextRipple++ % ripples.length]
      r.ring.position.set(x, SURFACE + 0.06, z)
      r.life = 1
      r.size = size
      r.ring.visible = true
    }

    // Moving water: white streaks that drift downstream past the bear, and
    // streaks that fall down the face of the waterfall behind it.
    const streak = (w: number, h: number, d: number) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
      )
      scene.add(mesh)
      return mesh
    }
    const current = Array.from({ length: 30 }, () => {
      const mesh = streak(0.22, 0.04, 1.4 + Math.random() * 2.2)
      mesh.position.set((Math.random() - 0.5) * 34, SURFACE + 0.05, -22 + Math.random() * 34)
      return { mesh, speed: 4.5 + Math.random() * 3.5 }
    })
    const falls = Array.from({ length: 22 }, () => {
      const mesh = streak(0.45, 4 + Math.random() * 6, 0.15)
      return { mesh, x: -15 + Math.random() * 11, drop: Math.random(), speed: 0.35 + Math.random() * 0.25 }
    })

    // Cute extras drifting through the scene: twinkling sparkles in the air
    // and butterflies fluttering over the banks.
    const sparkleColors = [0xffffff, 0xfff3a8, 0xffc4d6, 0xc9f5ff]
    const sparkles = Array.from({ length: 46 }, (_, i) => {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16 + Math.random() * 0.16),
        new THREE.MeshBasicMaterial({ color: sparkleColors[i % sparkleColors.length], transparent: true, opacity: 0, depthWrite: false }),
      )
      scene.add(mesh)
      return {
        mesh,
        x: (Math.random() - 0.5) * 70,
        y: 1.5 + Math.random() * 15,
        z: -46 + Math.random() * 54,
        phase: Math.random() * Math.PI * 2,
        rise: 0.25 + Math.random() * 0.5,
      }
    })
    const wingColors = [0xff8fa0, 0xffd23c, 0x8fd1ff, 0xc59bff, 0xffffff]
    const butterflies = wingColors.map((color, i) => {
      const body = new THREE.Group()
      const wings = [-1, 1].map((side) => {
        // Each wing hangs off a hinge at the body, so turning the hinge flaps it.
        const hinge = new THREE.Group()
        const wing = new THREE.Mesh(
          new THREE.PlaneGeometry(0.7, 0.9),
          new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
        )
        wing.rotation.x = -Math.PI / 2
        wing.position.x = side * 0.36
        hinge.add(wing)
        body.add(hinge)
        return { hinge, side }
      })
      scene.add(body)
      // Each one circles its own patch of bank, on either side of the river.
      return { body, wings, homeX: (i % 2 ? 1 : -1) * (22 + i * 2.5), homeZ: -6 - i * 5, phase: i * 1.7 }
    })

    // --- Catching fish: a click on the scene is turned into a ray from the
    // camera, and a leaping salmon close enough to that ray is caught. ---
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const fishUnder = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      return school.find((fish) => !fish.away && fish.sink < 0.3 && raycaster.ray.distanceToPoint(fish.model.position) < 2.6)
    }
    // Click effects. Hearts float up when the bear is patted; a ring pops
    // where a fish is grabbed. Both always turn to face the camera.
    const heartShape = new THREE.Shape()
    heartShape.moveTo(0, -0.5)
    heartShape.bezierCurveTo(-1.1, 0.2, -0.5, 1.0, 0, 0.45)
    heartShape.bezierCurveTo(0.5, 1.0, 1.1, 0.2, 0, -0.5)
    const hearts = Array.from({ length: 10 }, () => {
      const mesh = new THREE.Mesh(
        new THREE.ShapeGeometry(heartShape),
        new THREE.MeshBasicMaterial({ color: 0xff7a9c, transparent: true, opacity: 0, depthTest: false }),
      )
      mesh.visible = false
      mesh.renderOrder = 5
      scene.add(mesh)
      return { mesh, velocity: new THREE.Vector3(), life: 0 }
    })
    const pops = Array.from({ length: 4 }, () => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 1, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false }),
      )
      mesh.visible = false
      mesh.renderOrder = 5
      scene.add(mesh)
      return { mesh, life: 0 }
    })
    let nextPop = 0
    let hop = 0 // 1 when the bear starts a hop, falling to 0 as it lands
    let wiggle = 0 // 1 when the bear is patted, fading out
    let shake = 0 // a small camera jolt on each bite
    let bearScale = 1
    const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURFACE)
    const clickPoint = new THREE.Vector3()
    const bearMiddle = new THREE.Vector3()

    const onPointerDown = (event: PointerEvent) => {
      const caught = fishUnder(event) // also aims the ray for the checks below
      swipe = 1
      if (!caught) {
        // A click on the bear is a pat: it wiggles, hops and hearts float up.
        bearMiddle.set(0, bear.root.position.y, 0)
        if (raycaster.ray.distanceToPoint(bearMiddle) < 3 * bearScale) {
          wiggle = 1
          hop = 1
          hearts.forEach((heart, i) => {
            heart.mesh.position.set((Math.random() - 0.5) * 3 * bearScale, bear.root.position.y + (1.5 + Math.random() * 2) * bearScale, 1)
            heart.velocity.set((Math.random() - 0.5) * 2.5, 2.5 + Math.random() * 2, 0)
            heart.life = 1 + i * 0.04
            heart.mesh.visible = true
          })
          onPokeRef.current('pet')
          return
        }
        // A click on open water makes a splash that startles nearby fish into leaping away.
        if (raycaster.ray.intersectPlane(waterPlane, clickPoint) && inWater(clickPoint.x, clickPoint.z, 0)) {
          splash(clickPoint, 0.9)
          ripple(clickPoint.x, clickPoint.z, 4)
          ripple(clickPoint.x, clickPoint.z, 2.2)
          school.forEach((fish) => {
            if (fish.away || fish.leap || Math.hypot(fish.x - clickPoint.x, fish.z - clickPoint.z) > 9) return
            fish.heading = fish.target = Math.atan2(fish.z - clickPoint.z, fish.x - clickPoint.x)
            fish.nextLeap = 0
          })
          onPokeRef.current('splash')
        }
        return
      }
      // A fish was grabbed: a ring pops, sparks fly and the bear hops for it.
      const pop = pops[nextPop++ % pops.length]
      pop.mesh.position.copy(caught.model.position)
      pop.life = 1
      pop.mesh.visible = true
      burst(confetti, caught.model.position, 0.7, 7)
      hop = 1
      onPokeRef.current('catch')
      // The caught fish is gone; a new one swims up somewhere else shortly.
      queue.push({ from: caught.model.position.clone(), golden: caught.golden })
      caught.away = true
      caught.sink = 1
      caught.leap = null
      caught.back = clock.elapsedTime + (caught.golden ? 14 + Math.random() * 10 : 2.5)
      caught.model.visible = false
    }
    // The cursor is a 3D bear paw, drawn where the pointer is.
    // It lives in a small scene of its own that is drawn on top of the
    // main one, so nothing can ever hide it. The normal cursor is switched off
    // over the scene (in the CSS).
    const pawScene = new THREE.Scene()
    pawScene.add(new THREE.HemisphereLight(0xffffff, 0x9a7b5c, 2))
    const pawLight = new THREE.DirectionalLight(0xffffff, 1.6)
    pawLight.position.set(-4, 8, 10)
    pawScene.add(pawLight)
    const paw = new THREE.Group()
    // A blocky paw, like the bear's own, seen pad-side on: a brown palm with
    // four square toes, tan pads for contrast, and a dark outline so it reads
    // against any background.
    const fur = new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(150 / 255, 100 / 255, 64 / 255, THREE.SRGBColorSpace) })
    const pad = new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(226 / 255, 178 / 255, 132 / 255, THREE.SRGBColorSpace) })
    const outline = new THREE.MeshBasicMaterial({ color: 0x1f2a44 })
    const cube = new THREE.BoxGeometry(1, 1, 1)
    // One block: a unit cube stretched to (w, h, d). Fur blocks also get a
    // thin dark plate, slightly larger, behind them: an even outline.
    const block = (material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, outlined = false) => {
      const mesh = new THREE.Mesh(cube, material)
      mesh.scale.set(w, h, d)
      mesh.position.set(x, y, z)
      paw.add(mesh)
      if (outlined) {
        const edge = new THREE.Mesh(cube, outline)
        edge.scale.set(w + 0.12, h + 0.12, 0.04)
        edge.position.set(x, y, z - d / 2)
        paw.add(edge)
      }
    }
    block(fur, 1.2, 0.9, 0.4, 0, -0.14, 0, true) // palm
    block(pad, 0.66, 0.46, 0.1, 0, -0.18, 0.22) // palm pad
    ;[-0.48, -0.16, 0.16, 0.48].forEach((x, i) => {
      const y = i === 0 || i === 3 ? 0.6 : 0.72 // the two middle toes sit higher
      block(fur, 0.22, 0.3, 0.36, x, y, 0, true)
      block(pad, 0.13, 0.17, 0.1, x, y, 0.2)
    })
    paw.visible = false
    pawScene.add(paw)
    const pawTarget = new THREE.Vector3()
    const PAW_SIZE = 0.35
    let overFish = false
    let swipe = 0 // 1 at a click, falling to 0: the paw swats forward and back

    const onPointerMove = (event: PointerEvent) => {
      overFish = fishUnder(event) !== undefined // also aims the ray at the pointer
      // Touch screens have no hovering pointer, so the paw is for mice and pens.
      paw.visible = event.pointerType !== 'touch'
      pawTarget.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 8)
    }
    const onPointerLeave = () => {
      paw.visible = false
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerleave', onPointerLeave)

    const animate = () => {
      const delta = Math.min(clock.getDelta(), 0.05) // seconds since the last frame
      const t = clock.elapsedTime

      // Grow smoothly: ease the displayed weight towards the real one.
      shownWeight += (weightRef.current - shownWeight) * 0.06
      const { scale, fat } = growthFor(shownWeight)
      bearScale = scale
      bear.setGrowth(scale, fat)

      // Idle motion: breathing, a slow look-around and a wagging head.
      bear.root.rotation.y = bearTurn + Math.sin(t * 0.5) * 0.12

      // Pull the camera back as the bear gets bigger so it always fits.
      const narrow = camera.aspect < 1.5
      const distance = (narrow ? 27 : 19) * (0.6 + scale * 0.4)
      camera.position.set(distance * 0.45, 2.2 + scale * 1.6, distance)
      // Wide screens: look a little left so the bear sits right of the title.
      // Narrow screens: look above the bear so it sits below the title.
      camera.lookAt(narrow ? 0 : -3.5, (narrow ? 3.4 : 3.6) * scale, 0)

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
        else launchPoint.set(8 + Math.random() * 9, -0.5, 3 + Math.random() * 7)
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
          shake = 1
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
      bear.root.scale.setScalar(1 + chew * 0.035)
      bear.root.position.y += chew * 0.35 * scale

      // Hops and pats from clicks: a quick jump, and a happy side-to-side wiggle.
      hop = Math.max(0, hop - delta * 2.4)
      wiggle = Math.max(0, wiggle - delta * 1.2)
      bear.root.position.y += Math.sin((1 - hop) * Math.PI) * (hop > 0 ? 1.5 : 0) * scale
      bear.root.rotation.z = Math.sin(t * 22) * 0.1 * wiggle
      // Each bite gives the camera a tiny jolt.
      shake = Math.max(0, shake - delta * 5)
      camera.position.x += (Math.random() - 0.5) * 0.35 * shake
      camera.position.y += (Math.random() - 0.5) * 0.35 * shake

      hearts.forEach((heart) => {
        if (heart.life <= 0) return
        heart.life -= delta * 0.9
        heart.mesh.position.addScaledVector(heart.velocity, delta)
        heart.mesh.quaternion.copy(camera.quaternion)
        heart.mesh.scale.setScalar((0.5 + (1 - Math.min(1, heart.life)) * 0.5) * 0.9)
        ;(heart.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, heart.life * 2)
        if (heart.life <= 0) heart.mesh.visible = false
      })
      pops.forEach((pop) => {
        if (pop.life <= 0) return
        pop.life -= delta * 3
        pop.mesh.quaternion.copy(camera.quaternion)
        pop.mesh.scale.setScalar(0.6 + (1 - pop.life) * 3.2)
        ;(pop.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, pop.life)
        if (pop.life <= 0) pop.mesh.visible = false
      })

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

      const bearClear = 4.5 + scale * 2 // fish keep this far from the bear's middle
      school.forEach((fish) => {
        const { model } = fish
        // Hidden fish wait below, then come back up at a new spot.
        if (fish.away) {
          if (t < fish.back) {
            // Still hiding: keep diving until it is out of sight, then wait.
            fish.sink += (1 - fish.sink) * Math.min(1, delta * 3)
            model.position.y = SURFACE - 0.25 - fish.sink * 2.6
            model.visible = fish.sink < 0.97
            return
          }
          const spot = randomSpot(bearClear + 2)
          fish.x = spot.x
          fish.z = spot.z
          fish.away = false
          fish.nextLeap = t + 1.5 + Math.random() * 2
          // A golden salmon only stays a short while before diving again.
          if (fish.golden) fish.back = t + 9
        } else if (fish.golden && !fish.leap && t > fish.back) {
          fish.away = true
          fish.back = t + 12 + Math.random() * 10
        }
        fish.sink += ((fish.away ? 1 : 0) - fish.sink) * Math.min(1, delta * 3)
        model.visible = fish.sink < 0.97

        if (fish.leap) {
          // In the air: forward along its heading, up and down in an arc,
          // nose pointing along the path.
          const u = (t - fish.leap.start) / LEAP.seconds
          if (u >= 1) {
            fish.x = fish.leap.fromX + Math.cos(fish.heading) * fish.leap.length
            fish.z = fish.leap.fromZ + Math.sin(fish.heading) * fish.leap.length
            fish.leap = null
            ripple(fish.x, fish.z, 3.4)
            ripple(fish.x, fish.z, 2)
          } else {
            const along = fish.leap.length * u
            model.position.set(
              fish.leap.fromX + Math.cos(fish.heading) * along,
              SURFACE - 0.2 + 4 * LEAP.height * u * (1 - u),
              fish.leap.fromZ + Math.sin(fish.heading) * along,
            )
            const climb = (4 * LEAP.height * (1 - 2 * u)) / fish.leap.length
            model.rotation.set(0, -fish.heading, Math.atan(climb) + Math.sin(t * 34) * 0.12)
            return
          }
        }

        // Swimming: wander, turning a little at a time towards a new heading.
        if (t >= fish.nextTurn) {
          fish.nextTurn = t + 1 + Math.random() * 1.4
          fish.target = fish.heading + (Math.random() - 0.5) * 2.6
        }
        const speed = fish.golden ? 5.5 : 3.6
        let nx = fish.x + Math.cos(fish.heading) * speed * delta
        let nz = fish.z + Math.sin(fish.heading) * speed * delta
        if (!inWater(nx, nz, bearClear)) {
          // A bank or the bear is ahead: steer for open water instead.
          const spot = randomSpot(bearClear + 2)
          fish.target = Math.atan2(spot.z - fish.z, spot.x - fish.x)
          fish.nextTurn = t + 1.2
          nx = fish.x
          nz = fish.z
        }
        const turn = Math.atan2(Math.sin(fish.target - fish.heading), Math.cos(fish.target - fish.heading))
        fish.heading += Math.max(-3.2 * delta, Math.min(3.2 * delta, turn))
        fish.x = nx
        fish.z = nz
        // Its back shows just above the surface, and its body sways as it swims.
        model.position.set(fish.x, SURFACE - 0.25 - fish.sink * 2.6, fish.z)
        model.rotation.set(0, -fish.heading + Math.sin(t * 9 + fish.x) * 0.22, 0)
        if (!fish.away && t - fish.lastRipple > 0.7) {
          fish.lastRipple = t
          ripple(fish.x, fish.z, 1.6)
        }

        // The leap, when the water ahead is clear.
        if (!fish.away && fish.sink < 0.1 && t >= fish.nextLeap) {
          fish.nextLeap = t + 2.6 + Math.random() * 3
          const landX = fish.x + Math.cos(fish.heading) * LEAP.length
          const landZ = fish.z + Math.sin(fish.heading) * LEAP.length
          if (inWater(landX, landZ, bearClear)) {
            fish.leap = { start: t, fromX: fish.x, fromZ: fish.z, length: LEAP.length }
            ripple(fish.x, fish.z, 3)
            splash(new THREE.Vector3(fish.x, SURFACE, fish.z), 0.5)
          }
        }
      })

      // Ripples widen and fade.
      ripples.forEach((r) => {
        if (r.life <= 0) return
        r.life -= delta * 1.1
        const grown = 1 - r.life
        r.ring.scale.setScalar(0.4 + grown * r.size)
        ;(r.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, r.life) * 0.55
        if (r.life <= 0) r.ring.visible = false
      })

      // The current: streaks slide downstream and fade in and out at the ends.
      current.forEach((c) => {
        c.mesh.position.z += c.speed * delta
        if (c.mesh.position.z > 12) {
          c.mesh.position.z = -22
          c.mesh.position.x = (Math.random() - 0.5) * 34
        }
        const along = (c.mesh.position.z + 22) / 34 // 0 upstream, 1 downstream
        ;(c.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(along * Math.PI) * 0.75
      })
      // The waterfall: streaks drop down its face, which leans back towards the top.
      falls.forEach((f) => {
        f.drop = (f.drop + f.speed * delta) % 1
        const height = 1 - f.drop // 1 at the top, 0 at the pool
        f.mesh.position.set(f.x, 9 + height * 68, -67.2 - height * 9)
        ;(f.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(f.drop * Math.PI) * 0.6
      })
      // Sparkles float upward, twinkling, and start again from the bottom.
      sparkles.forEach((sp) => {
        sp.y += sp.rise * delta
        if (sp.y > 17) sp.y = 1.5
        sp.mesh.position.set(sp.x + Math.sin(t * 0.6 + sp.phase) * 1.2, sp.y, sp.z)
        sp.mesh.rotation.y = t * 1.5 + sp.phase
        const twinkle = 0.5 + 0.5 * Math.sin(t * 2.4 + sp.phase * 3)
        ;(sp.mesh.material as THREE.MeshBasicMaterial).opacity = twinkle * 0.85 * Math.min(1, (17 - sp.y) / 3, (sp.y - 1.5) / 2)
        sp.mesh.scale.setScalar(0.6 + twinkle * 0.6)
      })
      // Butterflies wander in loops, bobbing, with their wings flapping.
      butterflies.forEach((b) => {
        const a = t * 0.5 + b.phase
        const x = b.homeX + Math.sin(a) * 6
        const z = b.homeZ + Math.sin(a * 1.7) * 5
        b.body.position.set(x, 4.5 + Math.sin(a * 2.3) * 1.2 + Math.abs(Math.sin(t * 6 + b.phase)) * 0.25, z)
        b.body.rotation.y = Math.atan2(Math.cos(a) * 6, Math.cos(a * 1.7) * 8.5) // face the way it is flying
        const flap = Math.sin(t * 16 + b.phase) * 0.9
        b.wings.forEach((w) => (w.hinge.rotation.z = w.side * flap))
      })
      // The river's own foam bobs and slides a little, so it never sits still.
      if (foam) foam.position.set(0, Math.sin(t * 2.1) * 0.05, Math.sin(t * 1.1) * 0.5)

      if (pet) {
        // The capybara waddles beside the bear, keeping clear as the bear grows.
        pet.position.set(-6 - scale * 2.5, Math.abs(Math.sin(t * 3)) * 0.25, 4)
        pet.rotation.y = Math.sin(t * 0.8) * 0.3 + 0.9
      }
      clouds.forEach((cloud, index) => {
        cloud.position.x = ((cloud.position.x + 0.03 * (index + 1) + 200) % 400) - 200
      })

      // The paw cursor: follow the pointer, face the camera with a slight
      // tilt so its depth shows, grow a little over a fish, and swat on a click.
      if (paw.visible) {
        swipe = Math.max(0, swipe - delta * 4.5)
        paw.position.copy(pawTarget)
        paw.quaternion.copy(camera.quaternion)
        paw.rotateX(-0.12 - Math.sin(swipe * Math.PI) * 0.8)
        paw.rotateY(0.28)
        paw.rotateZ(-0.2 + (overFish ? Math.sin(t * 14) * 0.16 : 0))
        paw.scale.setScalar(PAW_SIZE * (overFish ? 1.25 : 1) * (1 + Math.sin(swipe * Math.PI) * 0.2))
      }

      renderer.autoClear = true
      renderer.render(scene, camera)
      // Draw the paw over the finished picture without wiping it.
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(pawScene, camera)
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
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave)
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="bear-scene"
      role="img"
      aria-label="The game's bear standing in a river with a waterfall behind it. Salmon swim and leap around it; clicking one feeds it to the bear, which grows as it eats."
    />
  )
}
