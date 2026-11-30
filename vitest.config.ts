import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const file = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@earendil-works\/pi-ai\/api\/(.*)$/, replacement: file('./node_modules/@earendil-works/pi-ai/dist/api/$1.js') },
      { find: '@earendil-works/pi-ai', replacement: file('./node_modules/@earendil-works/pi-ai/dist/index.js') },
      { find: '@deepseek-ai/dsh-llm', replacement: file('./node_modules/@deepseek-ai/dsh-llm/lib/index.js') },
    ],
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
  },
});
