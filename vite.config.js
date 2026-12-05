import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages(https://<id>.github.io/spanish-flashcards/)에서도 열리도록 상대 경로로 빌드한다.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
