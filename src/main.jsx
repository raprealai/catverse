import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

const rootEl = document.getElementById('root');

if (rootEl) {
  const root = createRoot(rootEl);
  root.render(<App />);
} else {
  console.error('Failed to locate the root element in index.html to render CatVerse.');
}
