import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'static-route-entries',
      enforce: 'post',
      generateBundle(_, bundle) {
        // Static hosts can serve a deep link even without a catch-all rewrite.
        for (const route of ['report', 'map', 'dashboard']) {
          this.emitFile({ type: 'asset', fileName: `${route}/index.html`, source: bundle['index.html'].source })
        }
      },
    },
  ],
})
