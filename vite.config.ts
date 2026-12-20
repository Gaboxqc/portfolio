// vitest/config re-exports Vite's defineConfig with the `test` field typed.
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import svgr from 'vite-plugin-svgr'
import { build, type Plugin } from 'vite'
import { resolve } from 'node:path'
import { prerender } from './scripts/prerender'

// Files served from a copy of the app shell (index.html). vercel.json rewrites
// each real route to its file; any other path falls through to 404.html, which
// Vercel serves with a 404 status while the app still shows its not-found page.
// /projects and /courses are then filled in by the pre-render below, and the
// dashboard keeps the plain shell as app.html, since index.html becomes the
// pre-rendered home page. Emitting the copies here means every route still
// has its file even if the pre-render step never runs.
const SHELL_COPIES = ['404.html', 'app.html', 'projects.html', 'courses.html']

const shellCopies = (): Plugin => ({
  name: 'shell-copies',
  apply: 'build',
  // 'post' runs after Vite's HTML plugin has added index.html to the bundle.
  enforce: 'post',
  generateBundle(_options, bundle) {
    const indexHtml = bundle['index.html']
    if (indexHtml?.type !== 'asset') return
    for (const fileName of SHELL_COPIES) {
      this.emitFile({ type: 'asset', fileName, source: indexHtml.source })
    }
  },
})

/**
 * After the browser build, builds src/entry-server.tsx for Node and uses it to
 * write real HTML for the public pages (scripts/prerender.ts). It lives in the
 * Vite build itself, rather than in an npm script, so it runs whatever build
 * command the host is set to.
 */
const prerenderPages = (): Plugin => {
  let root = ''
  let outDir = ''
  let isSsrBuild = false
  let apiUrl: string | undefined
  return {
    name: 'prerender-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = resolve(config.root, config.build.outDir)
      isSsrBuild = Boolean(config.build.ssr)
      apiUrl = config.env.VITE_API_URL
    },
    async closeBundle() {
      // The nested build below loads this same config; it must not recurse.
      if (isSsrBuild) return
      const ssrOutDir = resolve(root, 'dist-ssr')
      await build({
        root,
        logLevel: 'warn',
        build: { ssr: 'src/entry-server.tsx', outDir: ssrOutDir, emptyOutDir: true },
      })
      await prerender(
        outDir,
        resolve(ssrOutDir, 'entry-server.js'),
        resolve(root, 'src/locales'),
        apiUrl,
      )
    },
  }
}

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
    shellCopies(),
    prerenderPages(),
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
