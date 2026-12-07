import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works at https://<user>.github.io/FreshForager/ (and any
// other path). Routing uses the URL hash, so no server rewrites are needed.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
  test: { environment: 'node' },
})
