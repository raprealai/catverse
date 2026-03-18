import { useEffect, useRef } from 'react'

/**
 * useKeyboard — tracks W/A/S/D + Arrow key state
 * Returns a ref so that it can be read every frame in useFrame
 * without causing re-renders.
 */
export function useKeyboard() {
  const keys = useRef({
    forward: false,  // W or ArrowUp
    back: false,     // S or ArrowDown
    left: false,     // A or ArrowLeft
    right: false,    // D or ArrowRight
  })

  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.code) {
        case 'KeyW': case 'ArrowUp':    keys.current.forward = true;  break
        case 'KeyS': case 'ArrowDown':  keys.current.back    = true;  break
        case 'KeyA': case 'ArrowLeft':  keys.current.left    = true;  break
        case 'KeyD': case 'ArrowRight': keys.current.right   = true;  break
        default: break
      }
    }

    const handleKeyUp = (e) => {
      switch (e.code) {
        case 'KeyW': case 'ArrowUp':    keys.current.forward = false; break
        case 'KeyS': case 'ArrowDown':  keys.current.back    = false; break
        case 'KeyA': case 'ArrowLeft':  keys.current.left    = false; break
        case 'KeyD': case 'ArrowRight': keys.current.right   = false; break
        default: break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup',   handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup',   handleKeyUp)
    }
  }, [])

  return keys
}
