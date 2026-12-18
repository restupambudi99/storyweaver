import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'storyweaver',
    domains: ['storyweaver.arenka.biz.id'],
    compatibilityDate: '2026-12-18',
    compatibilityFlags: ['nodejs_compat', 'fetch_redirect_error'],
    entrypoint: './src/worker.ts',
    env: {
      ADMIN_PASSWORD_HASH: bindings.secret(),
      DB: bindings.d1({ name: 'storyweaver' }),
      MEDIA: bindings.r2({ name: 'storyweaver-media' }),
    },
  },
});
