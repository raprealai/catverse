import { useRef, useMemo } from 'react'
import * as THREE from 'three'

/**
 * ProceduralCat v4 — Stable & Safe
 * 
 * Works both in CatSelector (no animation) and GameScene (animated).
 * Now has internal safety refs if external ones aren't provided.
 */
export function ProceduralCat({ catData, legRefs = {}, ...props }) {
  // Unconditionally create fallback refs
  const fl_fall = useRef()
  const fr_fall = useRef()
  const bl_fall = useRef()
  const br_fall = useRef()
  const h_fall  = useRef()
  const tb_fall = useRef()
  const tm_fall = useRef()

  // Use provided refs or fallback to local ones to avoid crashes
  const fl_ref = legRefs.fl || fl_fall;
  const fr_ref = legRefs.fr || fr_fall;
  const bl_ref = legRefs.bl || bl_fall;
  const br_ref = legRefs.br || br_fall;
  
  const h_ref  = props.headRef || h_fall;
  const tb_ref = props.tailBaseRef || tb_fall;
  const tm_ref = props.tailMidRef || tm_fall;

  // ── Materials ──────────────────────────────────────────────
  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: catData.bodyColor, roughness: 0.65, metalness: 0,
  }), [catData.bodyColor])

  const accentMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: catData.stripeColor, roughness: 0.75,
  }), [catData.stripeColor])

  const bellyMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color(catData.bodyColor).lerp(new THREE.Color('#ffffff'), 0.45), roughness: 0.8,
  }), [catData.bodyColor])

  const eyeIrisMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: catData.eyeColor, emissive: catData.eyeColor, emissiveIntensity: 1.5, roughness: 0,
  }), [catData.eyeColor])

  const eyeWhiteMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f8f8f8' }), [])
  const pupilMat    = useMemo(() => new THREE.MeshStandardMaterial({ color: '#030008' }), [])
  const eyeShineMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.2 }), [])
  const noseMat     = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ff85a1' }), [])
  const collarMat   = useMemo(() => new THREE.MeshStandardMaterial({ color: catData.color, emissive: catData.color, emissiveIntensity: 0.4 }), [catData.color])
  const whiskerMat  = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }), [])
  const pawMat      = useMemo(() => new THREE.MeshStandardMaterial({ color: new THREE.Color(catData.bodyColor).lerp(new THREE.Color('#ffffff'), 0.5) }), [catData.bodyColor])

  // ── Geometry ───────────────────────────────────────────────
  return (
    <group>
      {/* ═══ BODY ═══ */}
      <mesh castShadow material={bodyMat}><sphereGeometry args={[0.45, 24, 18]} /></mesh>
      <mesh material={bellyMat} position={[0, -0.1, 0.32]}><sphereGeometry args={[0.22, 16, 12]} /></mesh>
      <mesh castShadow material={bodyMat} position={[0, 0.1, -0.28]}><sphereGeometry args={[0.32, 14, 12]} /></mesh>

      {/* ═══ HEAD ═══ */}
      <group ref={h_ref} position={[0, 0.72, 0.12]}>
        <mesh castShadow material={bodyMat}><sphereGeometry args={[0.32, 28, 20]} /></mesh>
        
        {/* Ears */}
        <mesh castShadow material={bodyMat} position={[-0.2, 0.28, 0]} rotation={[0, 0, -0.3]}><coneGeometry args={[0.1, 0.25, 12]} /></mesh>
        <mesh castShadow material={bodyMat} position={[0.2, 0.28, 0]} rotation={[0, 0, 0.3]}><coneGeometry args={[0.1, 0.25, 12]} /></mesh>
        <mesh material={accentMat} position={[-0.2, 0.26, 0.04]} rotation={[0, 0, -0.3]}><coneGeometry args={[0.06, 0.18, 10]} /></mesh>
        <mesh material={accentMat} position={[0.2, 0.26, 0.04]} rotation={[0, 0, 0.3]}><coneGeometry args={[0.06, 0.18, 10]} /></mesh>

        {/* Eyes */}
        <group position={[-0.13, 0.05, 0.28]}>
          <mesh material={eyeWhiteMat}><sphereGeometry args={[0.07, 14, 10]} /></mesh>
          <mesh material={eyeIrisMat} position={[0, 0, 0.04]}><sphereGeometry args={[0.05, 14, 10]} /></mesh>
          <mesh material={pupilMat} position={[0, 0, 0.075]}><sphereGeometry args={[0.03, 10, 8]} /></mesh>
          <mesh material={eyeShineMat} position={[0.02, 0.02, 0.088]}><sphereGeometry args={[0.012, 6, 6]} /></mesh>
        </group>
        <group position={[0.13, 0.05, 0.28]}>
          <mesh material={eyeWhiteMat}><sphereGeometry args={[0.07, 14, 10]} /></mesh>
          <mesh material={eyeIrisMat} position={[0, 0, 0.04]}><sphereGeometry args={[0.05, 14, 10]} /></mesh>
          <mesh material={pupilMat} position={[0, 0, 0.075]}><sphereGeometry args={[0.03, 10, 8]} /></mesh>
          <mesh material={eyeShineMat} position={[0.02, 0.02, 0.088]}><sphereGeometry args={[0.012, 6, 6]} /></mesh>
        </group>

        {/* Muzzle / Whiskers */}
        <mesh position={[0, -0.05, 0.31]} material={noseMat} rotation={[0,0,Math.PI/4]}><boxGeometry args={[0.03, 0.03,0.01]}/></mesh>
        <mesh position={[-0.15, -0.06, 0.32]} material={whiskerMat} rotation={[0,0,0.1]}><capsuleGeometry args={[0.005, 0.3, 4, 6]}/></mesh>
        <mesh position={[0.15, -0.06, 0.32]} material={whiskerMat} rotation={[0,0,-0.1]}><capsuleGeometry args={[0.005, 0.3, 4, 6]}/></mesh>

        {/* Collar & Bell */}
        <mesh position={[0, -0.23, 0]} rotation={[1.57, 0, 0]} material={collarMat}><torusGeometry args={[0.22, 0.025, 10, 32]}/></mesh>
        <mesh position={[0, -0.26, 0.23]} material={eyeShineMat}><sphereGeometry args={[0.032, 10, 10]} /></mesh>
      </group>

      {/* ═══ LEGS ═══ */}
      <group ref={fl_ref} position={[-0.25, -0.2, 0.2]}><mesh material={bodyMat} position={[0,-0.2,0]}><capsuleGeometry args={[0.09, 0.3, 8, 10]}/></mesh><mesh material={pawMat} position={[0,-0.4, 0.04]}><sphereGeometry args={[0.1, 10, 8]}/></mesh></group>
      <group ref={fr_ref} position={[0.25, -0.2, 0.2]}><mesh material={bodyMat} position={[0,-0.2,0]}><capsuleGeometry args={[0.09, 0.3, 8, 10]}/></mesh><mesh material={pawMat} position={[0,-0.4, 0.04]}><sphereGeometry args={[0.1, 10, 8]}/></mesh></group>
      <group ref={bl_ref} position={[-0.25, -0.2, -0.2]}><mesh material={bodyMat} position={[0,-0.2,0]}><capsuleGeometry args={[0.09, 0.3, 8, 10]}/></mesh><mesh material={pawMat} position={[0,-0.4, 0.04]}><sphereGeometry args={[0.1, 10, 8]}/></mesh></group>
      <group ref={br_ref} position={[0.25, -0.2, -0.2]}><mesh material={bodyMat} position={[0,-0.2,0]}><capsuleGeometry args={[0.09, 0.3, 8, 10]}/></mesh><mesh material={pawMat} position={[0,-0.4, 0.04]}><sphereGeometry args={[0.1, 10, 8]}/></mesh></group>

      {/* ═══ TAIL ═══ */}
      <group ref={tb_ref} position={[0, 0.15, -0.45]}>
        <mesh material={bodyMat}><capsuleGeometry args={[0.07, 0.4, 8, 8]}/></mesh>
        <group ref={tm_ref} position={[0, 0.35, 0]}>
          <mesh material={accentMat}><capsuleGeometry args={[0.06, 0.3, 8, 8]}/></mesh>
          <mesh material={bellyMat} position={[0, 0.28, 0]}><sphereGeometry args={[0.09, 10, 10]} /></mesh>
        </group>
      </group>
    </group>
  )
}
