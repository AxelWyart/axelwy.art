import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const kit = process.env.STAGESHOW_KIT;
if (!kit) throw new Error('Set STAGESHOW_KIT to the Stageshow kit directory.');

await build({
  entryPoints: [new URL('./scene.tsx', import.meta.url).pathname],
  outfile: new URL('./scene.js', import.meta.url).pathname,
  bundle: true,
  nodePaths: [resolve(dirname(require.resolve('react/package.json')), '..')],
  minify: true,
  jsx: 'automatic',
  format: 'esm',
  target: 'es2022',
  alias: { '@stageshow': resolve(kit) },
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
});
