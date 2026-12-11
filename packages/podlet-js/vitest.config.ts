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
import { podmanDesktopApiMockPlugin } from '@podman-desktop/api-mocks-vitest/plugin';
import { mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(viteConfig, {
  plugins: [podmanDesktopApiMockPlugin()],
  test: {
    include: ['src/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
    server: {
      deps: {
        // workaround for https://github.com/podman-desktop/podman-desktop/issues/20349:
        // the published mock uses `module.exports` in an ESM package, inline it so vitest transforms it
        inline: ['@podman-desktop/api-mocks-vitest'],
      },
    },
  },
});
