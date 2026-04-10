/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// react-force-graph-2d ships its own types, but fall back to `any` in case
// the types resolve oddly under TS bundler resolution.
declare module "react-force-graph-2d" {
  const ForceGraph2D: any;
  export default ForceGraph2D;
}
