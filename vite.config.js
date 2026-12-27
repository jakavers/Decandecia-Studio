import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './', // rutas relativas: sirve en /Decandecia-Studio/ y en un dominio propio
  plugins: [react()],
  build: {
    outDir: 'docs', // GitHub Pages publica la carpeta docs de main
    rolldownOptions: { input: ['index.html', 'admin.html'] },
  },
})
