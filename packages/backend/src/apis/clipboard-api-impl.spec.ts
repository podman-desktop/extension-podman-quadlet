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
import { expect, test, vi, beforeEach } from 'vitest';
import type { Clipboard } from '@podman-desktop/api';
import { ClipboardApiImpl } from '/@/apis/clipboard-api-impl';

const CLIPBOARD_MOCK: Clipboard = {
  writeText: vi.fn(),
  readText: vi.fn(),
};

beforeEach(() => {
  vi.resetAllMocks();
});

test('expect writeText to delegate to the extension clipboard API', async () => {
  vi.mocked(CLIPBOARD_MOCK.writeText).mockResolvedValue(undefined);
  const clipboard = new ClipboardApiImpl({
    clipboard: CLIPBOARD_MOCK,
  });

  await clipboard.writeText('hello world');

  expect(CLIPBOARD_MOCK.writeText).toHaveBeenCalledWith('hello world');
});

test('expect writeText error to be propagated', async () => {
  vi.mocked(CLIPBOARD_MOCK.writeText).mockRejectedValue(new Error('Something went wrong'));
  const clipboard = new ClipboardApiImpl({
    clipboard: CLIPBOARD_MOCK,
  });

  await expect(clipboard.writeText('hello world')).rejects.toThrow('Something went wrong');
});
