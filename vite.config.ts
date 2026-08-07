import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev: http://localhost:5173/
// Canlı: https://ibrahim9095.github.io/maliyye-kalendar/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'serve' ? '/' : '/maliyye-kalendar/',
}))
