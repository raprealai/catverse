import { useMediaPipeHands } from '../hooks/useMediaPipeHands'
import './HandOverlay.css'

/**
 * HandOverlay — renders the webcam feed + MediaPipe hand skeleton
 * in a corner overlay panel.
 */
export function HandOverlay() {
  const { videoRef, canvasRef } = useMediaPipeHands()

  return (
    <div className="hand-overlay" aria-label="Hand gesture camera feed">
      <div className="hand-overlay__label">
        <span className="hand-overlay__dot" />
        Hand Detection
      </div>

      {/* Hidden video element — MediaPipe reads from this */}
      <video
        ref={videoRef}
        className="hand-overlay__video"
        muted
        playsInline
        aria-hidden="true"
      />

      {/* Canvas where we draw the mirrored feed + skeleton */}
      <canvas
        ref={canvasRef}
        className="hand-overlay__canvas"
        width={320}
        height={240}
        aria-hidden="true"
      />

      <p className="hand-overlay__hint">Move hand UP to run forward! (Left/Right to turn)</p>
    </div>
  )
}
