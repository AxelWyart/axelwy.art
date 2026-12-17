import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    outDir: '../../V2/everassist',
    emptyOutDir: true,
    rollupOptions: {
      input: { preview: 'index.html', scene: 'src/scene.tsx' },
      output: { entryFileNames: '[name].js', assetFileNames: 'assets/[name][extname]' },
    },
  },
})
