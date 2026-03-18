import { useEffect, useRef, useCallback } from 'react'
import { useGameStore } from '../store/gameStore'

/**
 * useMediaPipeHands
 *
 * Initialises MediaPipe Hands using the CDN script approach so it works
 * reliably in Vite without build issues.
 *
 * Returns: { videoRef, canvasRef, isReady }
 */
export function useMediaPipeHands() {
  const videoRef  = useRef(null)
  const canvasRef = useRef(null)
  const handsRef  = useRef(null)
  const cameraRef = useRef(null)
  const isReady   = useRef(false)

  const setHandState = useGameStore((s) => s.setHandState)

  const onResults = useCallback((results) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    ctx.save()
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Mirror the video feed
    ctx.scale(-1, 1)
    ctx.translate(-canvas.width, 0)
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height)
    ctx.restore()

    if (
      results.multiHandLandmarks &&
      results.multiHandLandmarks.length > 0
    ) {
      const landmarks = results.multiHandLandmarks[0]
      setHandState(true, landmarks)

      // Draw skeleton
      if (window.drawConnectors && window.drawLandmarks && window.HAND_CONNECTIONS) {
        ctx.save()
        ctx.scale(-1, 1)
        ctx.translate(-canvas.width, 0)

        window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, {
          color: '#5eead4',
          lineWidth: 2,
        })
        window.drawLandmarks(ctx, landmarks, {
          color: '#ff6fcf',
          lineWidth: 1,
          radius: 4,
        })
        ctx.restore()
      }
    } else {
      setHandState(false, null)
    }
  }, [setHandState])

  useEffect(() => {
    // Load MediaPipe scripts dynamically so Vite doesn't choke on them
    const scripts = [
      'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
    ]

    let loaded = 0
    const tryInit = () => {
      loaded++
      if (loaded < scripts.length) return
      initMediaPipe()
    }

    const alreadyLoaded = scripts.every((src) =>
      document.querySelector(`script[src="${src}"]`)
    )

    if (alreadyLoaded) {
      // Scripts present — init directly
      initMediaPipe()
    } else {
      scripts.forEach((src) => {
        const existing = document.querySelector(`script[src="${src}"]`)
        if (existing) { tryInit(); return }
        const s = document.createElement('script')
        s.src = src
        s.crossOrigin = 'anonymous'
        s.onload = tryInit
        document.head.appendChild(s)
      })
    }

    function initMediaPipe() {
      if (isReady.current) return
      if (!window.Hands) { console.warn('MediaPipe Hands not available'); return }

      const hands = new window.Hands({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      })

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6,
      })

      hands.onResults(onResults)
      handsRef.current = hands

      // Start webcam
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })
        .then((stream) => {
          const video = videoRef.current
          if (!video) return
          video.srcObject = stream
          video.play()

          if (window.Camera) {
            const cam = new window.Camera(video, {
              onFrame: async () => {
                if (handsRef.current) {
                  await handsRef.current.send({ image: video })
                }
              },
              width: 640,
              height: 480,
            })
            cam.start()
            cameraRef.current = cam
          }

          isReady.current = true
        })
        .catch((err) => {
          console.warn('Webcam not available:', err.message)
        })
    }

    return () => {
      if (cameraRef.current) cameraRef.current.stop()
      if (handsRef.current) handsRef.current.close()
    }
  }, [onResults])

  return { videoRef, canvasRef, isReady }
}
