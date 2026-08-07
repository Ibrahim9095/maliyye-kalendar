import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Canlı: https://Ibrahim9095.github.io/maliyye-kalendar/
export default defineConfig({
  plugins: [react()],
  base: '/maliyye-kalendar/',
})
