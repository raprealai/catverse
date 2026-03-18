# 🐱 CatVerse — 3D Cat Adventure

CatVerse is an immersive, browser-based 3D game built with React, Three.js (React Three Fiber), and MediaPipe. 

It features interactive character selection, a beautiful atmospheric open world, and **AI-powered Hand Gesture Controls** via your webcam! Control your cat simply by moving your hand around!

## ✨ Features
* **Selectable Characters:** Choose from different procedurally generated cats.
* **Cinematic 3D World:** Glowing mushrooms, a winding stone path, floating islands, and a twinkling sky.
* **Post-processing:** High-fidelity visuals including Bloom, Vignette, and ACES Filmic tone mapping.
* **Gesture Controls:** Powered by Google's MediaPipe, you can control the cat by holding your hand up and sliding it through the air (Up/Down/Left/Right).
* **Keyboard Fallback:** Use standard WASD controls if you don't have a webcam.

## 🚀 Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) (v16 or higher)
* [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/catverse.git
   cd catverse
   ```

2. **Install dependencies:**
   Important: If you are using React 18, use the legacy peer deps flag so the highly specific versions of Three.js and Drei install correctly.
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Run the local development server:**
   ```bash
   npm run dev
   ```

4. **Play the game!**
   Open your browser and navigate to `http://localhost:5173`. Make sure to allow webcam access if you want to use the hand tracking features!

## ✋ How to use Gesture Controls
1. Allow webcam permissions when the game asks.
2. Hold your hand up in front of the camera (make sure your whole hand is visible).
3. Wait for the HUD in the top right to say **"Hand Detected! ✋"**.
4. Use your hand like an invisible joystick:
   * **Move UP** (towards the top of you screen): Cat runs **Forward**
   * **Move DOWN** (towards your lap): Cat runs **Backward**
   * **Move LEFT & RIGHT**: Cat turns

## 🛠️ Built With
* [React 18](https://reactjs.org/)
* [Vite](https://vitejs.dev/)
* [Three.js](https://threejs.org/)
* [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/)
* [React Three Drei](https://github.com/pmndrs/drei)
* [MediaPipe Hands](https://google.github.io/mediapipe/solutions/hands.html)
* [Zustand](https://github.com/pmndrs/zustand)

## 📝 License
This project is open-source and free to use! Have fun building your own 3D cat adventures.
