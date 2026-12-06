import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' deixa o site funcionar em qualquer pasta (ex.: GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: true },
})
