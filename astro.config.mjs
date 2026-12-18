import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import emdash from 'emdash/astro';
import { d1, r2 } from '@emdash-cms/cloudflare';

export default defineConfig({
  site: 'https://storyweaver.arenka.biz.id',
  output: 'server',
  adapter: cloudflare(),
  integrations: [react(), emdash({
    database: d1({ binding: 'DB' }),
    storage: r2({ binding: 'MEDIA' }),
    fonts: false,
    coEditing: false,
    toolbar: false,
    middleware: { outer: './src/server/access.ts' },
    auth: { type: 'storyweaver-password', entrypoint: './src/server/auth.ts', config: { autoProvision: true, syncRoles: true } },
  })],
});
