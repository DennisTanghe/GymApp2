import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // The app is deployed as static files on GitHub Pages:
  // https://dennistanghe.github.io/GymApp/
  base: '/GymApp/',
  plugins: [react(), tailwindcss()],
})
