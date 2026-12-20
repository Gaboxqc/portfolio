/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
}

interface Window {
  /** React Query cache the page was pre-rendered with, set by scripts/prerender.mjs. */
  __PRERENDER_STATE__?: import('@tanstack/react-query').DehydratedState
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.svg?react' {
  import * as React from 'react'
  const ReactComponent: React.FunctionComponent<React.SVGProps<SVGSVGElement>>
  export default ReactComponent
}
