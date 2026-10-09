/**********************************************************************
 * Copyright (C) 2026 Red Hat, Inc.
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
import type { Clipboard } from '@podman-desktop/api';
import { ClipboardApi } from '@podman-desktop/quadlet-extension-core-api';

interface Dependencies {
  clipboard: Clipboard;
}

export class ClipboardApiImpl extends ClipboardApi {
  constructor(protected dependencies: Dependencies) {
    super();
  }

  override writeText(value: string): Promise<void> {
    return this.dependencies.clipboard.writeText(value);
  }
}
