// vitest/config re-exports Vite's defineConfig with the `test` field typed.
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import svgr from 'vite-plugin-svgr'
import type { Plugin } from 'vite'

/**
 * Writes dist/404.html as a copy of index.html. vercel.json only rewrites the
 * real routes to index.html, so any other path falls through to this file and
 * Vercel serves it with a 404 status. The app still boots and the router shows
 * the not-found page, but search engines no longer see every typo as a page.
 */
const notFoundPage = (): Plugin => ({
  name: 'not-found-page',
  apply: 'build',
  // 'post' runs after Vite's HTML plugin has added index.html to the bundle.
  enforce: 'post',
  generateBundle(_options, bundle) {
    const indexHtml = bundle['index.html']
    if (indexHtml?.type !== 'asset') return
    this.emitFile({ type: 'asset', fileName: '404.html', source: indexHtml.source })
  },
})

export default defineConfig({
  // Resolves the `@/*` alias declared in tsconfig.app.json natively.
  resolve: { tsconfigPaths: true },
  plugins: [
    react(),
    tailwindcss(),
    // Icons are decorative by default, so hide them from assistive tech and
    // keep them out of the tab order. Any icon that carries meaning on its own
    // gets an accessible name from its parent link or button instead.
    svgr({ svgrOptions: { svgProps: { 'aria-hidden': 'true', focusable: 'false' } } }),
    notFoundPage(),
  ],
  build: {
    rollupOptions: {
      output: {
        // Split the large, rarely-changing dependencies into their own chunks so
        // a content change does not invalidate the whole vendor payload.
        manualChunks: (id) => {
          if (!id.includes('node_modules')) return
          if (/[\\/]framer-motion[\\/]/.test(id)) return 'motion'
          if (/[\\/]@radix-ui[\\/]/.test(id)) return 'radix'
          if (/[\\/](@tanstack|axios)[\\/]/.test(id)) return 'query'
          if (/[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id)) return 'react'
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // adminApi.ts parses this at import time; CI has no .env, so the tests
    // get a fixed placeholder origin instead of crashing on `new URL(undefined)`.
    env: { VITE_API_URL: 'http://localhost:8000/portfolio' },
  },
})
