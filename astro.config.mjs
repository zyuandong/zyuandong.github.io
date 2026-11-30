import { defineConfig } from 'astro/config';
import { parentAssets } from './integrations/parent-assets.js';

export default defineConfig({
  site: 'https://zyuandong.github.io',
  trailingSlash: 'never',
  compressHTML: true,
  build: {
    format: 'file',
  },
  integrations: [parentAssets()],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      langAlias: {
        liquid: 'html',
        yml: 'yaml',
        console: 'bash',
      },
    },
  },
});
