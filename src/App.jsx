import React, { Suspense, Component, useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { 
  EffectComposer, 
  Bloom, 
  ChromaticAberration, 
  Vignette, 
  ToneMapping 
} from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { useGameStore, getSelectedCatData } from './store/gameStore'
import { CatSelector } from './components/CatSelector'
import { GameScene } from './scenes/GameScene'
import { HUD } from './components/HUD'
import { HandOverlay } from './components/HandOverlay'
import './App.css'

// ── Error Boundary ──────────────────────────────────────────
class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', 
          alignItems: 'center', justifyContent: 'center', background: '#0a0818', color: '#ff6b6b', zIndex: 9999 }}>
          <h2 style={{ fontFamily: 'Fredoka One' }}>🐱 CatVerse Crashed!</h2>
          <p style={{ margin: '20px' }}>{this.state.error?.message ?? 'Unknown error'}</p>
          <button className="btn btn-primary" onClick={() => { localStorage.clear(); window.location.reload(); }}>Reset & Reload Game</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function LoadingFallback() {
  return (
    <div className="loading-screen">
      <div className="loading-paw">🐾</div>
      <div className="loading-spinner" />
      <p>Entering World…</p>
    </div>
  )
}

export default function App() {
  const { phase, selectedCatId, setPhase } = useGameStore()
  const catData = getSelectedCatData(selectedCatId)

  // LOG — helping debug 3D activation
  useEffect(() => {
    // 3D activation tracking could go to an analytics platform here.
  }, [phase, catData]);

  return (
    <div className="app-root">
      <AppErrorBoundary>
        {phase === 'select' && (
          <Suspense fallback={<LoadingFallback />}>
            <CatSelector />
          </Suspense>
        )}

        {phase === 'game' && (
          <>
            <Canvas
              id="game-canvas"
              className="game-canvas"
              camera={{ position: [0, 3.2, 6.5], fov: 58, near: 0.1, far: 400 }}
              shadows="soft"
              gl={{ 
                antialias: true, 
                alpha: false, 
                powerPreference: 'high-performance', 
                outputColorSpace: 'srgb' 
              }}
            >
              <Suspense fallback={null}>
                <GameScene catData={catData} />
                
                {/* FINAL PROFESSIONAL GRAPHICS PIPELINE */}
                <EffectComposer multisampling={0}> 
                  <Bloom intensity={1.5} luminanceThreshold={0.5} radius={0.7} mipmapBlur />
                  <ChromaticAberration blendFunction={BlendFunction.NORMAL} offset={[0.0008, 0.0008]} />
                  <Vignette darkness={0.55} blendFunction={BlendFunction.NORMAL} />
                  <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
                </EffectComposer>
              </Suspense>
            </Canvas>

            <HUD onBackToSelect={() => setPhase('select')} />
            <HandOverlay />
          </>
        )}
      </AppErrorBoundary>
    </div>
  )
}
