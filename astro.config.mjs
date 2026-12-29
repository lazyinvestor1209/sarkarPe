import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://sarkarpe.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  vite: { build: { sourcemap: false } }
});
