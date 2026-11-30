import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, '.test-dist');
const tscPath = resolve(rootDir, 'node_modules/typescript/bin/tsc');
const tsConfigPath = resolve(outDir, 'tsconfig.json');
const aliasHookPath = resolve(outDir, 'resolve-alias.cjs');

try {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    tsConfigPath,
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2020',
          module: 'commonjs',
          moduleResolution: 'node',
          jsx: 'react-jsx',
          esModuleInterop: true,
          strict: true,
          skipLibCheck: true,
          outDir: '.',
          rootDir: '..',
          baseUrl: '..',
          paths: {
            '@/*': ['src/*'],
          },
        },
        files: ['../tests/unit.test.ts'],
      },
      null,
      2
    )
  );

  writeFileSync(
    aliasHookPath,
    `const Module = require('node:module');
const path = require('node:path');
const origResolve = Module._resolveFilename;
const distSrc = path.resolve(__dirname, 'src');
Module._resolveFilename = function (request, parent, isMain, options) {
  if (typeof request === 'string' && request.startsWith('@/')) {
    return origResolve.call(this, path.join(distSrc, request.slice(2)), parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};
`
  );

  execFileSync(process.execPath, [tscPath, '-p', tsConfigPath], {
    stdio: 'inherit',
    cwd: rootDir,
  });

  execFileSync(
    process.execPath,
    ['--require', aliasHookPath, '--test', resolve(outDir, 'tests/unit.test.js')],
    { stdio: 'inherit', cwd: rootDir }
  );
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
