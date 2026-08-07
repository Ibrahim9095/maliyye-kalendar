import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages: https://USERNAME.github.io/maliyye-kalendar/
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_PAGES === 'true' ? '/maliyye-kalendar/' : '/',
})
