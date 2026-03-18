import { useRef, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  Sky,
  Stars,
  Environment,
  Cloud,
  Sparkles,
} from '@react-three/drei'
import * as THREE from 'three'
import { ProceduralCat } from '../components/ProceduralCat'
import { useKeyboard } from '../hooks/useKeyboard'
import { useGameStore } from '../store/gameStore'
// ─── Physics constants ─────────────────────────────────────
const BASE_SPEED   = 5.2
const CAM_DISTANCE = 6.5
const CAM_HEIGHT   = 3.2
const CAM_LAG      = 0.06
const BOUNDS       = 28
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// ─── Terrain height (shared fn, no import needed) ─────────
function terrainHeight(x, z) {
  return (
    Math.sin(x * 0.18) * 1.0 +
    Math.cos(z * 0.22) * 0.8 +
    Math.sin(x * 0.35 + z * 0.28) * 0.5 +
    Math.sin(x * 0.08 - z * 0.12) * 1.5
  )
}

// ─── Footstep dust particles ───────────────────────────────
function FootstepDust({ catGroupRef, isMovingRef }) {
  const particlesRef = useRef()
  const COUNT = 60
  const life = useRef(new Float32Array(COUNT).fill(0))
  const vel  = useRef(Array.from({ length: COUNT }, () => new THREE.Vector3()))

  const positions = useMemo(() => new Float32Array(COUNT * 3), [])
  const colors    = useMemo(() => new Float32Array(COUNT * 3), [])

  useFrame((_, delta) => {
    if (!particlesRef.current || !catGroupRef.current) return
    const px = catGroupRef.current.position
    const moving = isMovingRef.current

    for (let i = 0; i < COUNT; i++) {
      life.current[i] -= delta * (moving ? 1.8 : 3.0)

      // Respawn dead particles under cat if moving
      if (life.current[i] <= 0) {
        if (moving && Math.random() < 0.4) {
          life.current[i] = Math.random() * 0.6 + 0.2
          positions[i * 3]     = px.x + (Math.random() - 0.5) * 0.5
          positions[i * 3 + 1] = px.y - 0.25
          positions[i * 3 + 2] = px.z + (Math.random() - 0.5) * 0.5
          vel.current[i].set(
            (Math.random() - 0.5) * 0.8,
            Math.random() * 0.4 + 0.1,
            (Math.random() - 0.5) * 0.8
          )
        } else {
          positions[i * 3 + 1] = -999 // hide offscreen
        }
      } else {
        positions[i * 3]     += vel.current[i].x * delta
        positions[i * 3 + 1] += vel.current[i].y * delta
        positions[i * 3 + 2] += vel.current[i].z * delta
        vel.current[i].y -= 0.6 * delta // gravity
      }

      const l = Math.max(0, life.current[i])
      colors[i * 3]     = 0.8
      colors[i * 3 + 1] = 0.75
      colors[i * 3 + 2] = 0.65
    }

    particlesRef.current.geometry.attributes.position.needsUpdate = true
    particlesRef.current.geometry.attributes.color.needsUpdate = true
  })

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={COUNT} itemSize={3} />
        <bufferAttribute attach="attributes-color"    array={colors}    count={COUNT} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        vertexColors
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

// ─── Cat Controller ────────────────────────────────────────
function CatController({ catData }) {
  const catRef    = useRef()
  const velocity  = useRef(new THREE.Vector3())
  const catPos    = useRef(new THREE.Vector3(0, 0, 0))
  const catRotY   = useRef(0)
  const isMoving  = useRef(false)

  const keys = useKeyboard()
  const { camera } = useThree()

  useFrame((_, delta) => {
    const k = keys.current
    const store = useGameStore.getState()
    const speed = BASE_SPEED * (catData?.speed ?? 1.0) * delta

    let dx = 0, dz = 0

    // 1. Keyboard Map
    if (k.forward) dz -= 1
    if (k.back)    dz += 1
    if (k.left)    dx -= 1
    if (k.right)   dx += 1

    // 2. Hand Gesture Map (MediaPipe)
    if (store.handDetected && store.handLandmarks && store.handLandmarks.length > 9) {
      // Use the middle finger base (MCP) as the "palm center"
      const palm = store.handLandmarks[9]
      
      // Moving up/down (More sensitive: >0.55 is down, <0.45 is up)
      if (palm.y < 0.45) dz -= 1 // Hand high -> forward
      if (palm.y > 0.58) dz += 1 // Hand low -> backward
      
      // Moving left/right
      if (palm.x > 0.55) dx -= 1 // Hand left -> move left
      if (palm.x < 0.45) dx += 1 // Hand right -> move right
    }

    // Normalize diagonal movement
    if (dx !== 0 && dz !== 0) {
      const length = Math.sqrt(dx * dx + dz * dz)
      dx /= length
      dz /= length
    }

    isMoving.current = dx !== 0 || dz !== 0

    if (isMoving.current) {
      catRotY.current = Math.atan2(dx, dz)
      velocity.current.x += dx * speed
      velocity.current.z += dz * speed
    }

    velocity.current.multiplyScalar(0.80)

    catPos.current.x = clamp(catPos.current.x + velocity.current.x, -BOUNDS, BOUNDS)
    catPos.current.z = clamp(catPos.current.z + velocity.current.z, -BOUNDS, BOUNDS)

    const groundY = terrainHeight(catPos.current.x, catPos.current.z)

    if (catRef.current) {
      catRef.current.position.x += (catPos.current.x - catRef.current.position.x) * 0.15
      catRef.current.position.z += (catPos.current.z - catRef.current.position.z) * 0.15
      catRef.current.position.y += (groundY + 0.38 - catRef.current.position.y) * 0.18
      catRef.current.rotation.y += (catRotY.current - catRef.current.rotation.y) * 0.12
    }

    // Camera
    const cp = catRef.current?.position ?? catPos.current
    const behind = new THREE.Vector3(
      -Math.sin(catRotY.current) * CAM_DISTANCE,
       CAM_HEIGHT,
       Math.cos(catRotY.current) * CAM_DISTANCE,
    )
    camera.position.lerp(cp.clone().add(behind), CAM_LAG)
    camera.lookAt(cp.x, cp.y + 0.6, cp.z)
  })

  return (
    <group ref={catRef}>
      {/* Cat mesh — reads isMoving via ref stored on group userData */}
      <CatWithMovement catData={catData} isMovingRef={isMoving} />

      {/* Soft blob shadow on ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.37, 0]}>
        <circleGeometry args={[0.45, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {/* Footstep dust */}
      <FootstepDust catGroupRef={catRef} isMovingRef={isMoving} />
    </group>
  )
}

// Wrapper that reads isMoving ref every frame and passes to cat
function CatWithMovement({ catData, isMovingRef }) {
  const catInner = useRef()
  const walkPhase   = useRef(0)
  const fl = useRef(), fr = useRef(), bl = useRef(), br = useRef()
  const tailBase = useRef(), tailMid = useRef()
  const headRef  = useRef()

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    const moving = isMovingRef.current

    if (moving) walkPhase.current += delta * 9
    else        walkPhase.current += delta * 0.5
    const w = walkPhase.current

    // Body bob
    if (catInner.current) {
      catInner.current.position.y = moving
        ? Math.abs(Math.sin(w)) * 0.06
        : Math.sin(t * 1.8) * 0.025
    }

    // Head tilt
    if (headRef.current) {
      headRef.current.rotation.x = moving ? -0.10 : Math.sin(t * 0.9) * 0.04
      headRef.current.rotation.z = Math.sin(t * 1.1) * 0.035
    }

    // Leg walk
    const swing = moving ? 0.55 : 0.04
    if (fl.current) fl.current.rotation.x =  Math.sin(w) * swing
    if (fr.current) fr.current.rotation.x = -Math.sin(w) * swing
    if (bl.current) bl.current.rotation.x = -Math.sin(w) * swing
    if (br.current) br.current.rotation.x =  Math.sin(w) * swing

    // Tail
    if (tailBase.current) {
      tailBase.current.rotation.x = moving ? -0.6 + Math.sin(w * 2) * 0.25 : -0.3 + Math.sin(t * 2.5) * 0.2
      tailBase.current.rotation.z = Math.sin(t * 1.8) * 0.15
    }
    if (tailMid.current) {
      tailMid.current.rotation.x = moving ? -0.5 : -0.8 + Math.sin(t * 2) * 0.3
    }
  })

  return (
    <group ref={catInner}>
      <ProceduralCat
        catData={catData}
        legRefs={{ fl, fr, bl, br }}
        tailBaseRef={tailBase}
        tailMidRef={tailMid}
        headRef={headRef}
      />
    </group>
  )
}

// ─── Terrain ───────────────────────────────────────────────
function Terrain() {
  const geo = useMemo(() => {
    const SEG = 140
    const g = new THREE.PlaneGeometry(130, 130, SEG, SEG)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const colors = new Float32Array(pos.count * 3)

    const grassCol  = new THREE.Color('#4a7c59')
    const darkGrass = new THREE.Color('#2d5a35')
    const hillCol   = new THREE.Color('#7aad72')
    const pathCol   = new THREE.Color('#c4a882')
    const dirtCol   = new THREE.Color('#8b6f47')

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = terrainHeight(x, z)
      pos.setY(i, y)

      let c = grassCol.clone()
      if (y > 1.8)  c.lerp(hillCol, Math.min(1, (y - 1.8) / 1.5))
      if (y < -0.3) c.lerp(darkGrass, Math.min(1, (-y - 0.3) * 0.5))

      // Winding path
      const pathDist = Math.abs(x - Math.sin(z * 0.12) * 5 - Math.sin(z * 0.05) * 3)
      if (pathDist < 2.2) {
        const blend = Math.max(0, 1 - pathDist / 2.2)
        c.lerp(blend > 0.6 ? pathCol : dirtCol, blend * 0.9)
      }

      colors[i * 3]     = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <mesh receiveShadow geometry={geo}>
      <meshStandardMaterial vertexColors roughness={0.88} metalness={0} />
    </mesh>
  )
}

// ─── Water plane ───────────────────────────────────────────
function Water({ position }) {
  const ref = useRef()
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.material.opacity = 0.70 + Math.sin(clock.getElapsedTime() * 1.1) * 0.08
      ref.current.rotation.z += 0.001
    }
  })

  return (
    <group position={[px, groundY - 0.25, pz]}>
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.2, 48]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={0.3}
          roughness={0.05}
          metalness={0.7}
          transparent
          opacity={0.72}
        />
      </mesh>
      {/* Ripple ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.8, 3.2, 48]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <pointLight color="#38bdf8" intensity={0.8} distance={8} position={[0, 0.5, 0]} />
    </group>
  )
}

// ─── Trees ─────────────────────────────────────────────────
function Tree({ position, scale = 1, variant = 0 }) {
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)

  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5c3d1e', roughness: 0.95 }), [])
  const leaf1Mat = useMemo(() => new THREE.MeshStandardMaterial({
    color: variant === 1 ? '#1a4a28' : variant === 2 ? '#2d6b3f' : '#3a7d44',
    roughness: 0.85, emissive: '#0a1a0a', emissiveIntensity: 0.12
  }), [variant])
  const leaf2Mat = useMemo(() => new THREE.MeshStandardMaterial({
    color: variant === 1 ? '#2a6a3c' : variant === 2 ? '#4a9c5d' : '#5aad6e',
    roughness: 0.82, emissive: '#0a1a0a', emissiveIntensity: 0.1
  }), [variant])

  return (
    <group position={[px, groundY, pz]} scale={scale}>
      <mesh castShadow material={trunkMat} position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.13, 0.2, 1.5, 8]} />
      </mesh>
      {/* Bushy layered canopy */}
      <mesh castShadow material={leaf1Mat} position={[0, 2.0, 0]}>
        <coneGeometry args={[1.0, 1.6, 8]} />
      </mesh>
      <mesh castShadow material={leaf2Mat} position={[0, 2.95, 0]}>
        <coneGeometry args={[0.72, 1.35, 8]} />
      </mesh>
      <mesh castShadow material={leaf1Mat} position={[0, 3.7, 0]}>
        <coneGeometry args={[0.46, 1.1, 8]} />
      </mesh>
      <mesh castShadow material={leaf2Mat} position={[0, 4.25, 0]}>
        <coneGeometry args={[0.26, 0.72, 8]} />
      </mesh>
    </group>
  )
}

// ─── Glowing Mushrooms ─────────────────────────────────────
function Mushroom({ position, color = '#ff6fcf', scale = 1 }) {
  const ref = useRef()
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)

  const stemMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f0e6d3', roughness: 0.7 }), [])
  const capMat  = useMemo(() => new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.1,
  }), [color])
  const spotMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.35,
  }), [])

  useFrame(({ clock }) => {
    if (ref.current) {
      const emi = 0.6 + Math.sin(clock.getElapsedTime() * 2.2 + px) * 0.35
      ref.current.children.forEach((c) => {
        if (c.material?.emissive && c.material.color.getHexString() !== 'ffffff') {
          c.material.emissiveIntensity = emi
        }
      })
    }
  })

  return (
    <group ref={ref} position={[px, groundY, pz]} scale={scale}>
      <mesh castShadow material={stemMat} position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.075, 0.1, 0.44, 8]} />
      </mesh>
      <mesh castShadow material={capMat} position={[0, 0.58, 0]}>
        <sphereGeometry args={[0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      </mesh>
      {[[0, 0.22], [0.15, 0.08], [-0.13, 0.12]].map(([ox, oz], i) => (
        <mesh key={i} material={spotMat} position={[ox, 0.7, oz]}>
          <sphereGeometry args={[0.036, 6, 6]} />
        </mesh>
      ))}
      <pointLight color={color} intensity={0.7} distance={3.5} position={[0, 0.8, 0]} />
    </group>
  )
}

// ─── Crystal Tower ─────────────────────────────────────────
function Crystal({ position, color = '#a78bfa', height = 2.5 }) {
  const ref = useRef()
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)

  const mat = useMemo(() => new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.55,
    roughness: 0.04, metalness: 0.85, transparent: true, opacity: 0.88,
  }), [color])

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y += 0.004
      ref.current.children[0].material.emissiveIntensity =
        0.45 + Math.sin(clock.getElapsedTime() * 1.6 + px * 0.5) * 0.3
    }
  })

  return (
    <group ref={ref} position={[px, groundY, pz]}>
      <mesh castShadow material={mat} position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.09, 0.3, height, 6]} />
      </mesh>
      <mesh castShadow material={mat} position={[0, height + 0.32, 0]}>
        <coneGeometry args={[0.3, 0.65, 6]} />
      </mesh>
      <mesh castShadow material={mat} position={[-0.3, height * 0.38, 0.12]} rotation={[0.2, 0.3, 0.5]}>
        <cylinderGeometry args={[0.055, 0.18, height * 0.62, 6]} />
      </mesh>
      <mesh castShadow material={mat} position={[0.28, height * 0.5, -0.1]} rotation={[-0.1, -0.4, -0.3]}>
        <cylinderGeometry args={[0.04, 0.14, height * 0.5, 6]} />
      </mesh>
      <pointLight color={color} intensity={1.0} distance={6} />
    </group>
  )
}

// ─── Magic Orb (collectible) ───────────────────────────────
function MagicOrb({ position, color, delay = 0 }) {
  const ref = useRef()
  const [px, py, pz] = position

  const mat = useMemo(() => new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 1.1,
    roughness: 0.0, metalness: 0.35, transparent: true, opacity: 0.92,
  }), [color])
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.4,
  }), [color])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime() + delay
    ref.current.position.y = py + Math.sin(t * 1.4) * 0.3
    ref.current.rotation.y += 0.016
    ref.current.rotation.x += 0.008
    // Pulse light intensity
    const light = ref.current.children.find(c => c.isLight)
    if (light) light.intensity = 0.8 + Math.sin(t * 3.2) * 0.4
  })

  return (
    <group ref={ref} position={[px, py, pz]}>
      <mesh castShadow material={mat}>
        <icosahedronGeometry args={[0.24, 1]} />
      </mesh>
      <pointLight color={color} intensity={0.9} distance={5} />
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.35, 0.022, 8, 32]} />
        <primitive object={ringMat} attach="material" />
      </mesh>
      <mesh rotation={[Math.PI / 3, 0.5, 0]}>
        <torusGeometry args={[0.28, 0.015, 8, 32]} />
        <primitive object={ringMat} attach="material" />
      </mesh>
    </group>
  )
}

// ─── Flowers ───────────────────────────────────────────────
function FlowerPatch({ position }) {
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)
  const palette  = ['#ff6fcf', '#fde68a', '#5eead4', '#ff85b3', '#c4b5fd', '#fb923c']
  const stemMat  = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3a7d44', roughness: 0.9 }), [])

  return (
    <group position={[px, groundY, pz]}>
      {Array.from({ length: 6 }).map((_, i) => {
        const angle = (i / 6) * Math.PI * 2
        const r = 0.8 + (i % 3) * 0.35
        const fx = Math.sin(angle) * r
        const fz = Math.cos(angle) * r
        const color = palette[i % palette.length]
        return (
          <group key={i} position={[fx, 0, fz]}>
            <mesh material={stemMat}>
              <cylinderGeometry args={[0.014, 0.014, 0.3, 5]} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.072, 8, 6]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} roughness={0.4} />
            </mesh>
            {/* Petals */}
            {[0, 1, 2, 3, 4].map((p) => (
              <mesh
                key={p}
                position={[
                  Math.sin((p / 5) * Math.PI * 2) * 0.1,
                  0.2,
                  Math.cos((p / 5) * Math.PI * 2) * 0.1,
                ]}
              >
                <sphereGeometry args={[0.038, 6, 5]} />
                <meshStandardMaterial color={color} roughness={0.5} transparent opacity={0.9} />
              </mesh>
            ))}
          </group>
        )
      })}
    </group>
  )
}

// ─── Rock cluster ──────────────────────────────────────────
function RockCluster({ position, scale = 1 }) {
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7c7c8e', roughness: 0.92, metalness: 0.06 }), [])

  return (
    <group position={[px, groundY - 0.12, pz]} scale={scale}>
      <mesh castShadow receiveShadow material={mat} rotation={[0.22, 0.5, 0.12]}>
        <dodecahedronGeometry args={[0.38, 0]} />
      </mesh>
      <mesh castShadow material={mat} position={[0.28, 0.08, 0.1]} rotation={[0.4, 1.2, 0.2]}>
        <dodecahedronGeometry args={[0.24, 0]} />
      </mesh>
      <mesh castShadow material={mat} position={[-0.22, 0.04, -0.15]} rotation={[1.0, 0.6, 0.3]}>
        <dodecahedronGeometry args={[0.18, 0]} />
      </mesh>
    </group>
  )
}

// ─── Floating Island ───────────────────────────────────────
function FloatingIsland({ position, delay = 0 }) {
  const ref = useRef()
  const [px, py, pz] = position
  const grassMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3d8c50', roughness: 0.85 }), [])
  const rockMat  = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8b8b9e', roughness: 0.9, metalness: 0.05 }), [])
  const leafMat  = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2d6a3f', roughness: 0.85 }), [])
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5c3d1e', roughness: 0.9 }), [])

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = py + Math.sin(clock.getElapsedTime() * 0.5 + delay) * 0.5
      ref.current.rotation.y += 0.0008
    }
  })

  return (
    <group ref={ref} position={[px, py, pz]}>
      {/* Slab top */}
      <mesh castShadow material={grassMat} position={[0, 0.32, 0]}>
        <cylinderGeometry args={[2.0, 1.4, 0.55, 12]} />
      </mesh>
      {/* Rocky underside */}
      <mesh castShadow material={rockMat} position={[0, -0.85, 0]}>
        <cylinderGeometry args={[1.4, 0.5, 2.3, 10]} />
      </mesh>
      {/* Stalactites */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2
        return (
          <mesh key={i} castShadow material={rockMat}
            position={[Math.sin(a) * 0.7, -1.9, Math.cos(a) * 0.7]}
            rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.18, 0.6, 6]} />
          </mesh>
        )
      })}
      {/* Mini tree on island */}
      <mesh castShadow material={trunkMat} position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 0.85, 7]} />
      </mesh>
      <mesh castShadow material={leafMat} position={[0, 2.35, 0]}>
        <coneGeometry args={[0.75, 1.5, 8]} />
      </mesh>
      <mesh castShadow material={leafMat} position={[0, 3.1, 0]}>
        <coneGeometry args={[0.48, 1.1, 8]} />
      </mesh>
      <pointLight color="#a78bfa" intensity={0.6} distance={8} position={[0, 1, 0]} />
    </group>
  )
}

// ─── Fireflies ─────────────────────────────────────────────
function Fireflies({ count = 300 }) {
  const ref = useRef()
  const palette = ['#ff6fcf', '#5eead4', '#a78bfa', '#fde68a', '#7dd3fc', '#f9a8d4']

  const { positions, colors, offsets } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const off = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 56
      pos[i * 3 + 1] = Math.random() * 6 + 0.4
      pos[i * 3 + 2] = (Math.random() - 0.5) * 56
      const c = new THREE.Color(palette[i % palette.length])
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
      off[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, colors: col, offsets: off }
  }, [count])

  const dynamicPos = useMemo(() => new Float32Array(positions), [positions])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const posAttr = ref.current.geometry.attributes.position

    for (let i = 0; i < count; i++) {
      const o = offsets[i]
      const s = 0.18 + (i % 5) * 0.06
      posAttr.setXYZ(
        i,
        positions[i * 3]     + Math.sin(t * s + o)       * 0.6,
        positions[i * 3 + 1] + Math.sin(t * s * 1.3 + o) * 0.8,
        positions[i * 3 + 2] + Math.cos(t * s + o * 1.5) * 0.6,
      )
    }
    posAttr.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={dynamicPos} count={count} itemSize={3} />
        <bufferAttribute attach="attributes-color"    array={colors}     count={count} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.065}
        vertexColors
        transparent
        opacity={0.95}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

// ─── Lanterns hanging from invisible poles ──────────────────
function Lantern({ position }) {
  const ref = useRef()
  const [px, , pz] = position
  const groundY = terrainHeight(px, pz)
  const lanternColor = '#fde68a'

  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: lanternColor, emissive: lanternColor, emissiveIntensity: 1.2,
    roughness: 0.2, transparent: true, opacity: 0.85,
  }), [])
  const frameMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#78350f', roughness: 0.7, metalness: 0.4,
  }), [])

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.8 + px) * 0.08
      ref.current.children[0].material.emissiveIntensity = 1.0 + Math.sin(clock.getElapsedTime() * 2 + px) * 0.35
    }
  })

  return (
    <group position={[px, groundY + 3.5, pz]}>
      {/* Pole */}
      <mesh position={[0, -1.75, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 3.5, 6]} />
        <primitive object={frameMat} attach="material" />
      </mesh>
      {/* Lantern body */}
      <group ref={ref}>
        <mesh castShadow material={bodyMat}>
          <cylinderGeometry args={[0.18, 0.18, 0.35, 8]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} material={frameMat}>
          <cylinderGeometry args={[0.06, 0.18, 0.12, 8]} />
        </mesh>
        <mesh position={[0, -0.25, 0]} material={frameMat}>
          <cylinderGeometry args={[0.18, 0.06, 0.12, 8]} />
        </mesh>
        <pointLight color={lanternColor} intensity={1.2} distance={7} castShadow={false} />
      </group>
    </group>
  )
}

// ─── Stone Path Markers ────────────────────────────────────
function PathStones() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c4a882', roughness: 0.92 }), [])
  const stones = useMemo(() => {
    const arr = []
    for (let z = -25; z < 25; z += 2.2) {
      const x = Math.sin(z * 0.12) * 5 + Math.sin(z * 0.05) * 3
      arr.push([x - 0.5, z], [x + 0.5, z])
    }
    return arr
  }, [])

  return (
    <>
      {stones.map(([x, z], i) => {
        const y = terrainHeight(x, z)
        return (
          <mesh key={i} receiveShadow material={mat}
            position={[x, y + 0.01, z]}
            rotation={[-Math.PI / 2, 0, Math.random() * Math.PI]}>
            <circleGeometry args={[0.28 + Math.random() * 0.12, 8]} />
          </mesh>
        )
      })}
    </>
  )
}

// ─── Main GameScene ─────────────────────────────────────────
export function GameScene({ catData }) {
  return (
    <>
      {/* Atmospheric fog */}
      <fog attach="fog" args={['#b8ccdc', 30, 100]} />

      {/* Sky */}
      <Sky
        distance={450000}
        sunPosition={[1, 0.28, 0.1]}
        inclination={0.49}
        azimuth={0.25}
        turbidity={10}
        rayleigh={2.5}
        mieCoefficient={0.005}
        mieDirectionalG={0.82}
      />

      {/* Stars (visible near horizon) */}
      <Stars radius={120} depth={60} count={2500} factor={2.8} fade speed={0.3} />

      {/* Clouds */}
      <Cloud position={[-14, 14, -22]} speed={0.3} opacity={0.55} scale={[4.5, 1.8, 4.5]} />
      <Cloud position={[18, 16, -32]}  speed={0.2} opacity={0.5}  scale={[5.5, 1.5, 5.5]} />
      <Cloud position={[2, 18, -48]}   speed={0.25} opacity={0.4} scale={[6.5, 1.4, 6.5]} />
      <Cloud position={[-25, 12, 10]}  speed={0.18} opacity={0.45} scale={[5, 1.6, 5]} />

      {/* HDRI environment */}
      <Environment preset="sunset" />

      {/* ── Lighting ── */}
      <ambientLight intensity={0.55} color="#d4c8f0" />
      {/* Main sun — soft shadows */}
      <directionalLight
        position={[18, 22, 12]}
        intensity={2.4}
        color="#fff8e8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={100}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-bias={-0.0008}
        shadow-radius={3}
      />
      {/* Cool fill from opposite side */}
      <directionalLight position={[-14, 8, -12]} intensity={0.5} color="#a0b8e0" />
      {/* Sky/Ground hemisphere */}
      <hemisphereLight skyColor="#87ceeb" groundColor="#4a7c59" intensity={0.55} />
      {/* Cat personal light */}
      <pointLight position={[0, 5, 0]} intensity={0.35} color={catData.color} distance={12} />

      {/* ── World ── */}
      <Terrain />
      <PathStones />

      {/* Trees */}
      {[
        { p: [-8, 0, -7],  s: 0.95, v: 0 }, { p: [-10, 0, -15], s: 1.1, v: 1 },
        { p: [-5, 0, -21], s: 0.85, v: 2 }, { p: [7, 0, -13],   s: 1.0, v: 0 },
        { p: [12, 0, -9],  s: 0.9,  v: 1 }, { p: [15, 0, -20],  s: 1.15, v: 2 },
        { p: [19, 0, -6],  s: 0.8,  v: 0 }, { p: [-17, 0, -5],  s: 1.05, v: 1 },
        { p: [-15, 0, 9],  s: 0.9,  v: 2 }, { p: [17, 0, 11],   s: 1.0,  v: 0 },
        { p: [-7, 0, 17],  s: 0.85, v: 1 }, { p: [9, 0, 19],    s: 1.1,  v: 2 },
        { p: [-21, 0, -12],s: 1.2,  v: 0 }, { p: [21, 0, -17],  s: 0.95, v: 1 },
        { p: [-19, 0, 16], s: 1.05, v: 2 }, { p: [22, 0, 5],    s: 0.88, v: 0 },
        { p: [-4, 0, 22],  s: 0.92, v: 1 }, { p: [5, 0, -25],   s: 1.08, v: 2 },
      ].map(({ p, s, v }, i) => <Tree key={i} position={p} scale={s} variant={v} />)}

      {/* Mushrooms */}
      {[
        { p: [-4,0,-6],  c: '#ff6fcf' }, { p: [5,0,-9],   c: '#a78bfa' },
        { p: [-7,0, 5],  c: '#5eead4' }, { p: [3,0,8],    c: '#fde68a' },
        { p: [-2,0,-13], c: '#ff6fcf' }, { p: [9,0,3],    c: '#7dd3fc' },
        { p: [-9,0,-3],  c: '#c4b5fd' }, { p: [6,0,14],   c: '#fbbf24' },
        { p: [13,0,-3],  c: '#ff6fcf' }, { p: [-12,0,4],  c: '#5eead4' },
        { p: [2,0,-17],  c: '#a78bfa' }, { p: [-6,0,11],  c: '#fde68a' },
      ].map(({ p, c }, i) => (
        <Mushroom key={i} position={p} color={c} scale={0.75 + (i % 4) * 0.2} />
      ))}

      {/* Crystals */}
      {[
        { p: [-11,0,-11], c: '#a78bfa', h: 3.0 }, { p: [10,0,-17], c: '#5eead4', h: 2.6 },
        { p: [-6,0,13],   c: '#ff6fcf', h: 2.9 }, { p: [14,0,7],   c: '#fde68a', h: 2.3 },
        { p: [-16,0,-16], c: '#7dd3fc', h: 3.6 }, { p: [17,0,-8],  c: '#f472b6', h: 2.5 },
        { p: [-13,0,12],  c: '#a78bfa', h: 2.1 },
      ].map(({ p, c, h }, i) => <Crystal key={i} position={p} color={c} height={h} />)}

      {/* Magic orbs */}
      {[
        { p: [-3,1.5,-5],  c: '#ff6fcf', d: 0   }, { p: [5,1.8,-8],   c: '#5eead4', d: 1.2 },
        { p: [-6,1.6,4],   c: '#a78bfa', d: 0.6 }, { p: [3,1.7,7],    c: '#fde68a', d: 1.8 },
        { p: [8,1.5,-3],   c: '#7dd3fc', d: 0.9 }, { p: [-9,1.9,-8],  c: '#f472b6', d: 2.1 },
        { p: [0,1.7,-10],  c: '#c4b5fd', d: 1.5 }, { p: [-4,1.6,9],   c: '#fbbf24', d: 0.3 },
      ].map(({ p, c, d }, i) => <MagicOrb key={i} position={p} color={c} delay={d} />)}

      {/* Flower patches */}
      {[[-2,0,-3],[4,0,-5],[-5,0,3],[2,0,6],[-3,0,9],[7,0,1],[0,0,-8],[-8,0,8],[10,0,-2]].map((p, i) => (
        <FlowerPatch key={i} position={p} />
      ))}

      {/* Rock clusters */}
      {[[-5,0,-8],[7,0,-5],[-8,0,2],[4,0,-12],[11,0,3],[-12,0,8],[6,0,-18],[0,0,15]].map((p, i) => (
        <RockCluster key={i} position={p} scale={0.55 + (i % 4) * 0.22} />
      ))}

      {/* Water */}
      <Water position={[6, 0, -7]} />
      <Water position={[-8, 0, -14]} />

      {/* Floating islands */}
      <FloatingIsland position={[-14, 10, -20]} delay={0}   />
      <FloatingIsland position={[16,  12, -15]} delay={1.5} />
      <FloatingIsland position={[-9,  14, -30]} delay={0.8} />

      {/* Lanterns */}
      {[[-3,0,-2],[3,0,-2],[-3,0,3],[3,0,3],[0,0,-6],[0,0,6]].map((p, i) => (
        <Lantern key={i} position={p} />
      ))}

      {/* Fireflies */}
      <Fireflies count={320} />

      {/* Drei Sparkles — ambient magic */}
      <Sparkles count={140} scale={[55, 9, 55]} size={1.4} speed={0.35} opacity={0.7}  color="#a78bfa" />
      <Sparkles count={90}  scale={[45, 6, 45]} size={0.9} speed={0.55} opacity={0.65} color="#5eead4" />
      <Sparkles count={60}  scale={[35, 4, 35]} size={0.7} speed={0.4}  opacity={0.5}  color="#fde68a" />

      {/* Player cat */}
      <CatController catData={catData} />
    </>
  )
}
