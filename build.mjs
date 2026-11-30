import { createRequire } from 'node:module';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// esbuild 只在构建期使用，作为 devDependency 安装。
const esbuild = require('esbuild');

const serverExternals = [
  '@deepseek-ai/schemastery',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-atomic-write',
  '@deepseek-ai/dsh-home-paths',
  '@deepseek-ai/dsh-host-webserver',
  '@deepseek-ai/dsh-llm',
  '@deepseek-ai/dsh-llm-pi-ai',
  '@deepseek-ai/dsh-settings',
  '@earendil-works/pi-ai',
  '@earendil-works/pi-ai/api/openai-completions.lazy',
  '@earendil-works/pi-ai/*',
  'undici',
];

const outDir = join(__dirname, 'lib');
mkdirSync(outDir, { recursive: true });

async function buildServer() {
  const result = await esbuild.build({
    entryPoints: [join(__dirname, 'src/index.ts')],
    outfile: join(outDir, 'index.js'),
    platform: 'node',
    format: 'esm',
    target: 'node22',
    bundle: true,
    sourcemap: false,
    external: serverExternals,
    logLevel: 'warning',
  });
  if (result.errors.length) process.exit(1);
  writeFileSync(
    join(outDir, 'index.d.ts'),
    'export declare const name: string;\nexport declare const inject: string[];\nexport declare const Config: unknown;\nexport declare function apply(ctx: any, config: any): Promise<void>;\n'
  );
}

async function buildClient() {
  const result = await esbuild.build({
    entryPoints: [join(__dirname, 'src/client/index.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    target: 'es2022',
    jsx: 'automatic',
    platform: 'browser',
    minify: false,
    logLevel: 'warning',
    loader: { '.css': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    external: ['react', 'react/jsx-runtime', 'react-dom'],
  });
  if (result.errors.length) process.exit(1);
  const body = result.outputFiles[0].text;
  const wrapped = [
    'window.__ModuleLoader__.load({',
    '  id: "dsh-connect-deepseek-account",',
    '  factory: (require) => {',
    '    var module = { exports: {} };',
    '    var exports = module.exports;',
    body,
    '',
    '    return module.exports;',
    '  }',
    '});',
    '',
  ].join('\n');
  writeFileSync(join(outDir, 'client.js'), wrapped);
}

await buildServer();
await buildClient();
chmodSync(join(outDir, 'index.js'), 0o644);
