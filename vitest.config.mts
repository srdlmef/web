import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    globalSetup: ['./tests/setup-bd.ts'],
    env: {
      MAIL_TRANSPORT: 'fake',
      APP_URL: 'https://x.vercel.app',
      ADMIN_EMAILS: 'srdlmef@gmail.com',
      AUTH_SECRET: 'test',
      GMAIL_USER: 'srdlmef@gmail.com',
      DATABASE_URL: 'postgres://sr:sr@localhost:5433/sr_test',
    },
  },
});
