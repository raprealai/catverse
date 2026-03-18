import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * CatVerse Game Store — Professional v5
 * 
 * Re-enabled PERSISTENCE after confirming the mount works. 🐾
 */

export const CAT_OPTIONS = [
  { 
    id: 'tabby', 
    name: 'Tabby Tom', 
    emoji: '🐱', 
    color: '#f59e0b', 
    bodyColor: '#fcd34d', 
    stripeColor: '#d97706', 
    earColor: '#fbbf24', 
    eyeColor: '#22c55e', 
    description: 'A playful orange tabby!', 
    speed: 1.0 
  },
  { 
    id: 'midnight', 
    name: 'Midnight', 
    emoji: '🐈‍⬛', 
    color: '#6366f1', 
    bodyColor: '#1e1b4b', 
    stripeColor: '#312e81', 
    earColor: '#4338ca', 
    eyeColor: '#f59e0b', 
    description: 'A mysterious black cat!', 
    speed: 1.1 
  },
  { 
    id: 'snowball', 
    name: 'Snowball', 
    emoji: '🤍', 
    color: '#e2e8f0', 
    bodyColor: '#f8fafc', 
    stripeColor: '#cbd5e1', 
    earColor: '#f1f5f9', 
    eyeColor: '#3b82f6', 
    description: 'The fluffiest white kitty!', 
    speed: 0.9 
  },
]

export const useGameStore = create(
  persist(
    (set) => ({
      phase: 'select',
      setPhase: (phase) => set({ phase }),
      
      selectedCatId: 'tabby',
      setSelectedCat: (id) => set({ selectedCatId: id }),
      
      handDetected: false,
      handLandmarks: null,
      setHandState: (detected, landmarks) => 
        set({ handDetected: detected, handLandmarks: landmarks }),
    }),
    {
      name: 'catverse-storage-v2', // New name to avoid collision with Phase 1
      partialize: (state) => ({ 
        selectedCatId: state.selectedCatId,
        phase: state.phase 
      }),
    }
  )
)

export function getSelectedCatData(id) {
  return CAT_OPTIONS.find((c) => c.id === id) ?? CAT_OPTIONS[0]
}
