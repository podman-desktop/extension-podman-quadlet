/**********************************************************************
 * Copyright (C) 2025 Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 ***********************************************************************/
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';
import { codecovVitePlugin } from '@codecov/vite-plugin';

const PACKAGE_ROOT = __dirname;

/**
 * Vite plugin to fix ssh2-sftp-client v13's use of `import.meta.url`
 * which is not valid in the CJS output format. The library reads its
 * own version via `fileURLToPath(new URL('../package.json', import.meta.url))`
 * — in CJS this throws `TypeError: Invalid URL`. We replace the whole
 * expression with a static version string.
 *
 * @see https://github.com/podman-desktop/extension-podman-quadlet/issues/2019
 */
function fixSsh2SftpClientPlugin(): { name: string; transform(code: string, id: string): string | undefined } {
  let cachedVersion: string | undefined;
  function getVersion(): string {
    if (cachedVersion) return cachedVersion;
    try {
      const pkgPath = join(PACKAGE_ROOT, '../../node_modules/ssh2-sftp-client/package.json');
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version: string };
      cachedVersion = pkg.version;
    } catch {
      cachedVersion = '13.0.1';
    }
    return cachedVersion;
  }

  return {
    name: 'fix-ssh2-sftp-client',
    transform(code: string, id: string): string | undefined {
      if (!id.includes('ssh2-sftp-client')) return undefined;
      if (!code.includes('import.meta.url')) return undefined;
      // Use simple string check instead of complex regex to avoid sonarjs/super-linear-regex
      // The upstream source is always the same formatting.
      const marker = 'fileURLToPath(new URL(\'../package.json\', import.meta.url))';
      if (!code.includes(marker)) return undefined;
      // Replace the JSON.parse(fs.readFileSync(...)) assignment with a static string.
      // Match both with and without trailing comma after the fs.readFileSync call.
      const version = getVersion();
      const replacement = `const packageVersion = "${version}";`;
      let next = code;
      next = next.replace(
        'const { version: packageVersion } = JSON.parse(\n  fs.readFileSync(fileURLToPath(new URL(\'../package.json\', import.meta.url)), \'utf8\'),\n);',
        replacement,
      );
      next = next.replace(
        'const { version: packageVersion } = JSON.parse(\n  fs.readFileSync(fileURLToPath(new URL(\'../package.json\', import.meta.url)), \'utf8\')\n);',
        replacement,
      );
      if (next !== code) return next;
      return undefined;
    },
  };
}

/**
 * @type {import('vite').UserConfig}
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
  mode: process.env.MODE,
  root: PACKAGE_ROOT,
  envDir: process.cwd(),
  plugins: [
    codecovVitePlugin({
      enableBundleAnalysis: process.env.CODECOV_TOKEN !== undefined,
      bundleName: 'backend',
      uploadToken: process.env.CODECOV_TOKEN,
      telemetry: false,
    }),
    fixSsh2SftpClientPlugin(),
  ],
  resolve: {
    alias: {
      '/@/': join(PACKAGE_ROOT, 'src') + '/',
    },
  },
  build: {
    sourcemap: 'inline',
    target: 'esnext',
    outDir: 'dist',
    assetsDir: '.',
    minify: process.env.MODE === 'production' ? 'esbuild' : false,
    lib: {
      entry: 'src/extension.ts',
      formats: ['cjs'],
    },
    rollupOptions: {
      external: ['ssh2', '@podman-desktop/api', ...builtinModules.flatMap(p => [p, `node:${p}`])],
      output: {
        entryFileNames: '[name].cjs',
      },
    },
    emptyOutDir: true,
    reportCompressedSize: false,
  },
});
