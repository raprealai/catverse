import React from 'react'
import { useGameStore, getSelectedCatData } from '../store/gameStore'
import './HUD.css'

/**
 * HUD v5 — Stabilized with explicit React import.
 */
export function HUD({ onBackToSelect }) {
  const { selectedCatId, handDetected } = useGameStore()
  const cat = getSelectedCatData(selectedCatId)

  return (
    <div className="hud" role="complementary" aria-label="Game HUD">
      {/* ── Top-left: Cat badge ── */}
      <div className="hud-badge hud-cat" style={{ '--cat-color': cat.color }}>
        <div className="hud-cat__glow" />
        <span className="hud-badge__emoji">{cat.emoji}</span>
        <div className="hud-badge__text">
          <span className="hud-badge__label">Playing as</span>
          <span className="hud-badge__name">{cat.name}</span>
        </div>
      </div>

      {/* ── Top-right: Hand detection ── */}
      <div className={`hud-badge hud-hand ${handDetected ? 'hud-hand--active' : ''}`}>
        <span className="hud-badge__emoji">{handDetected ? '✋' : '🤚'}</span>
        <div className="hud-badge__text">
          <span className="hud-badge__label">Gesture Cam</span>
          <span className="hud-badge__name">
            {handDetected ? 'Hand detected!' : 'No hand'}
          </span>
        </div>
        <div className={`hud-dot ${handDetected ? 'hud-dot--live' : ''}`} />
      </div>

      {/* ── Bottom-center: Controls ── */}
      <nav className="hud-controls" aria-label="Keyboard controls">
        <div className="hud-key-cluster">
          <div className="hud-key-row">
            <kbd className="hud-key hud-key--wide" aria-label="W — forward">W</kbd>
          </div>
          <div className="hud-key-row">
            <kbd className="hud-key" aria-label="A — left">A</kbd>
            <kbd className="hud-key" aria-label="S — back">S</kbd>
            <kbd className="hud-key" aria-label="D — right">D</kbd>
          </div>
        </div>
        <span className="hud-controls__label">Move cat</span>
      </nav>

      {/* ── Bottom-right: Back btn ── */}
      <button
        id="hud-back-btn"
        className="hud-back-btn"
        onClick={onBackToSelect}
        aria-label="Back to cat selection"
      >
        🐾 Change Cat
      </button>
    </div>
  )
}
