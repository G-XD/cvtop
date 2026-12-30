import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  // Keep fixture builds and the live dev server from sharing Vite's dependency cache.
  cacheDir: './.astro/cache',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // Vite replaces its default deny list when this option is set.
  vite: {
    server: {
      fs: {
        deny: [
          '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**',
          '*.pdf', 'resume.*.yaml', '*.local.{yaml,yml}', '**/exports/**',
        ],
      },
    },
  },
  build: { inlineStylesheets: 'always' },
});
