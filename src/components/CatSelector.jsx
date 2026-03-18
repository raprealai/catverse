import React, { useRef, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PresentationControls, Environment, Float, Sparkles, Stars } from '@react-three/drei'
import { useGameStore, CAT_OPTIONS } from '../store/gameStore'
import { ProceduralCat } from './ProceduralCat'
import './CatSelector.css'

// ── Platform helper for previews ──────────────────────────
function PreviewPlatform({ color = '#fff' }) {
  const ref = useRef()
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.4
  })
  return (
    <group ref={ref} position={[0, -0.6, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.12, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.35}
          roughness={0.2}
          metalness={0.7}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
        <ringGeometry args={[0.72, 0.85, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} depthWrite={false} />
      </mesh>
    </group>
  )
}

// ── Preview Scene for Cards ───────────────────────────────
function CatPreview({ catData }) {
  return (
    <Canvas
      style={{ width: '100%', height: '180px', background: 'transparent' }}
      camera={{ position: [0, 0.6, 2.6], fov: 38 }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={0.5} color="#d4c8f0" />
      <pointLight position={[2, 4, 3]}  intensity={2.5} color="#fff5e0" castShadow />
      <pointLight position={[-2, 2, -2]} intensity={0.5} color="#b0c4f0" />
      <pointLight position={[0, 1, 0]}   intensity={0.8} color={catData.color ?? '#fff'} distance={4} />
      <Environment preset="sunset" />
      <Sparkles count={30} scale={[2.5, 2.5, 2.5]} size={0.8} speed={0.5} color={catData.color ?? '#fff'} opacity={0.7} />

      <PresentationControls
        global
        config={{ mass: 1, tension: 200 }}
        rotation={[0, -0.3, 0]}
        polar={[-0.25, 0.25]}
        azimuth={[-0.8, 0.8]}
        speed={1.5}
      >
        <Float speed={2} rotationIntensity={0} floatIntensity={0.3}>
          <group position={[0, 0.25, 0]}>
            {/* V4 cat has integrated safety refs! */}
            <ProceduralCat catData={catData} legRefs={{}} />
          </group>
        </Float>
        <PreviewPlatform color={catData.color} />
      </PresentationControls>
    </Canvas>
  )
}

// ── Main UI Export ──────────────────────────────────────────
export function CatSelector() {
  const { selectedCatId, setSelectedCat, setPhase } = useGameStore()

  // Track the selected cat for analytics/performance if needed.
  React.useEffect(() => {
     // Analytics hook could go here.
  }, [selectedCatId]);

  return (
    <div className="selector-wrapper">
      {/* ── BACKGROUND LAYER ── */}
      <div className="selector-bg">
        <Canvas
          className="selector-bg-canvas"
          style={{ width: '100vw', height: '100vh', background: '#0d0b1e' }}
          camera={{ position: [0, 0, 1], fov: 75 }}
          gl={{ alpha: false }}
        >
          <Stars radius={80} depth={60} count={2500} factor={3} fade speed={0.3} />
          <ambientLight intensity={0.1} />
        </Canvas>
      </div>

      {/* ── UI LAYER ── */}
      <div className="selector-content-overlay">
        <header className="selector-header">
          <div className="selector-logo-row">
            <span className="selector-paw">🐾</span>
            <h1 className="selector-title">CatVerse</h1>
            <span className="selector-paw">🐾</span>
          </div>
          <p className="selector-subtitle">Choose your adventurer — drag to rotate!</p>
        </header>

        <div className="cat-grid" role="radiogroup" aria-label="Choose your cat">
          {CAT_OPTIONS.map((cat) => {
            const isSelected = selectedCatId === cat.id
            return (
              <button
                key={cat.id}
                id={`cat-card-${cat.id}`}
                className={`cat-card ${isSelected ? 'cat-card--selected' : ''}`}
                onClick={() => setSelectedCat(cat.id)}
                role="radio"
                aria-checked={isSelected}
                style={{ '--cat-color': cat.color }}
              >
                <div className="cat-card__preview">
                  <Suspense fallback={<div style={{ paddingTop: '80px', textAlign: 'center' }}>🐾 Loading...</div>}>
                    <CatPreview catData={cat} />
                  </Suspense>
                  {isSelected && <div className="cat-card__selected-ring" />}
                </div>

                <div className="cat-card__info">
                  <div className="cat-card__name-row">
                    <span className="cat-card__emoji">{cat.emoji}</span>
                    <h2 className="cat-card__name">{cat.name}</h2>
                    {isSelected && <span className="cat-card__check">✓</span>}
                  </div>
                  <p className="cat-card__desc">{cat.description}</p>
                  <div className="cat-card__stats">
                    <div className="stat-row">
                      <span className="stat-label">⚡ Speed</span>
                      <div className="stat-bar">
                        <div className="stat-fill" style={{ width: `${cat.speed * 82}%`, '--color': cat.color }} />
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="selector-footer">
          <button
            id="play-btn"
            className="btn btn-primary play-btn"
            onClick={() => selectedCatId && setPhase('game')}
            disabled={!selectedCatId}
          >
            {selectedCatId ? '✨ Enter CatVerse' : 'Pick a cat first!'}
          </button>
          <p className="selector-tip">💡 Drag the cats to rotate them in 3D</p>
        </div>

      </div>
    </div>
  )
}
