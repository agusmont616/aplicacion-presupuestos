import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Proceso principal: Node completo. Acá viven SQLite, el disco y las ventanas.
  main: {
    plugins: [externalizeDepsPlugin()]
  },

  // Puente entre main y la interfaz.
  preload: {
    plugins: [externalizeDepsPlugin()]
  },

  // La interfaz (React). No tiene acceso a Node.
  renderer: {
    root: 'src/renderer',
    resolve: {
      alias: {
        '@': resolve('src/renderer/src'),
        '@shared': resolve('src/shared'),
        // Los logos viven en resources/ porque el PDF y el splash también los
        // usan desde el proceso principal. El alias evita tener una copia
        // duplicada dentro de src/ solo para la interfaz.
        '@recursos': resolve('resources')
      }
    },
    build: {
      rollupOptions: {
        input: { index: resolve('src/renderer/index.html') }
      }
    },
    plugins: [react()]
  }
})
