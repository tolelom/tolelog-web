/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { PRIVATE_ROUTE_PATHS } from './src/privateRoutes'

const PRIVATE_ROUTES = new Set<string>(PRIVATE_ROUTE_PATHS);

function normalizePath(p: string): string {
  if (p === '/' || p === '') return '/';
  return p.startsWith('/') ? p.slice(1) : p;
}

async function discoverDynamicRoutes(): Promise<string[]> {
  const apiBase =
    process.env.VITE_SSG_API_URL
    || process.env.VITE_API_URL
    || 'https://api.tolelom.xyz';
  const url = `${apiBase.replace(/\/$/, '')}/sitemap.xml`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`[ssg] sitemap fetch ${res.status} ${url} — 동적 라우트 prerender 생략`);
      return [];
    }
    const xml = await res.text();
    const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1]);
    const paths = locs
      .map(loc => {
        try { return new URL(loc).pathname; }
        catch { return loc.startsWith('/') ? loc : null; }
      })
      .filter((p): p is string => !!p && /^\/(post|user|series)\//.test(p));
    console.info(`[ssg] sitemap 에서 ${paths.length} 개 공개 라우트 발견`);
    return paths;
  } catch (err) {
    console.warn(`[ssg] sitemap 접근 실패 — 동적 라우트 prerender 생략:`, err instanceof Error ? err.message : err);
    return [];
  }
}

export default defineConfig({
  plugins: [react()],
  ssr: {
    noExternal: ['highlight.js', 'dompurify', 'react-helmet-async'],
  },
  ssgOptions: {
    async includedRoutes(paths) {
      const staticPublic = paths.filter(p => {
        const norm = normalizePath(p);
        if (norm === '*') return false;
        if (norm.includes(':')) return false;
        return !PRIVATE_ROUTES.has(norm);
      });
      const discovered = (await discoverDynamicRoutes()).map(normalizePath);
      const all = new Set<string>([...staticPublic.map(normalizePath), ...discovered]);
      all.delete('');
      all.add('/');
      return Array.from(all);
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    env: { VITE_SITE_URL: 'https://blog.tolelom.xyz' },
    coverage: {
      reporter: ['text', 'json-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/test/**', 'src/test-utils/**', 'src/main.tsx', 'src/vite-env.d.ts', 'src/types/**'],
      thresholds: { lines: 58, branches: 50 },
    },
  },
})
