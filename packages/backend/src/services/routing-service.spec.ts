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

import type { WebviewPanel, navigation as NavigationApi } from '@podman-desktop/api';

import { beforeEach, vi, test, expect, describe } from 'vitest';
import { RoutingService } from '/@/services/routing-service';

const PANEL_MOCK: WebviewPanel = {
  webview: {
    postMessage: vi.fn(),
  },
  reveal: vi.fn(),
} as unknown as WebviewPanel;

const NAVIGATION_API_MOCK: typeof NavigationApi = {
  navigateToResources: vi.fn(),
  pushHistoryEntry: vi.fn(),
  onDidNavigateToHistoryEntry: vi.fn(),
} as unknown as typeof NavigationApi;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(PANEL_MOCK.webview.postMessage).mockResolvedValue(true);
});

function getRoutingService(): RoutingService {
  return new RoutingService({
    panel: PANEL_MOCK,
    navigation: NAVIGATION_API_MOCK,
  });
}

describe('RoutingService#openQuadletCompose', () => {
  test.each<{ filepath: string; expected: string }>([
    { filepath: '/home/user/compose.yaml', expected: '%2Fhome%2Fuser%2Fcompose.yaml' },
    { filepath: '/home/user/100%/compose.yaml', expected: '%2Fhome%2Fuser%2F100%25%2Fcompose.yaml' },
    { filepath: '/home/user/a+b c&d#e/compose.yaml', expected: '%2Fhome%2Fuser%2Fa%2Bb+c%26d%23e%2Fcompose.yaml' },
  ])('filepath $filepath should be encoded in the route', async ({ filepath, expected }) => {
    const routing = getRoutingService();
    await routing.openQuadletCompose(filepath);

    expect(routing.read()).toStrictEqual(`/quadlets/compose?filepath=${expected}`);
    expect(PANEL_MOCK.reveal).toHaveBeenCalledOnce();
  });
});

describe('RoutingService#pushHistory', () => {
  test('should delegate to navigation.pushHistoryEntry with correct arguments', async () => {
    vi.mocked(NAVIGATION_API_MOCK.pushHistoryEntry).mockReturnValue(undefined);

    const routing = getRoutingService();
    await routing.pushHistory('/quadlets/details', 'Quadlets');

    expect(NAVIGATION_API_MOCK.pushHistoryEntry).toHaveBeenCalledExactlyOnceWith({ id: '/quadlets/details', label: 'Quadlets' });
  });

  test('should propagate error from pushHistoryEntry', async () => {
    vi.mocked(NAVIGATION_API_MOCK.pushHistoryEntry).mockRejectedValue(new Error('push failed'));

    const routing = getRoutingService();

    await expect(routing.pushHistory('/route', 'label')).rejects.toThrow('push failed');
  });
});

describe('RoutingService#init history integration', () => {
  test('should subscribe to onDidNavigateToHistoryEntry on init', async () => {
    const disposeMock = vi.fn();
    vi.mocked(NAVIGATION_API_MOCK.onDidNavigateToHistoryEntry).mockReturnValue({
      dispose: disposeMock,
    } as unknown as ReturnType<typeof NavigationApi.onDidNavigateToHistoryEntry>);

    const routing = getRoutingService();
    await routing.init();

    expect(NAVIGATION_API_MOCK.onDidNavigateToHistoryEntry).toHaveBeenCalledExactlyOnceWith(expect.any(Function));
    // callback is the first argument
  });

  test('history navigation should update route and reveal panel', async () => {
    let historyCallback: (event: { id: string }) => void = () => {};
    vi.mocked(NAVIGATION_API_MOCK.onDidNavigateToHistoryEntry).mockImplementation(callback => {
      historyCallback = callback;
      return { dispose: vi.fn() } as unknown as ReturnType<typeof NavigationApi.onDidNavigateToHistoryEntry>;
    });

    const routing = getRoutingService();
    await routing.init();

    // Simulate user navigating back via host history
    historyCallback({ id: '/previous-route' });

    // write is async (notify + reveal); wait a microtask
    await vi.waitFor(() => {
      expect(routing.read()).toStrictEqual('/previous-route');
    });
    expect(PANEL_MOCK.reveal).toHaveBeenCalledOnce();
  });

  test('dispose should dispose the history listener', async () => {
    const disposeMock = vi.fn();
    vi.mocked(NAVIGATION_API_MOCK.onDidNavigateToHistoryEntry).mockReturnValue({
      dispose: disposeMock,
    } as unknown as ReturnType<typeof NavigationApi.onDidNavigateToHistoryEntry>);

    const routing = getRoutingService();
    await routing.init();
    routing.dispose();

    expect(disposeMock).toHaveBeenCalledOnce();
    // second dispose should not throw
    expect(() => routing.dispose()).not.toThrow();
  });
});

test('RoutingService#navigateToResources should use the navigation api', async () => {
  vi.mocked(NAVIGATION_API_MOCK.navigateToResources).mockResolvedValue(undefined);

  const routing = getRoutingService();
  await routing.navigateToResources();

  expect(NAVIGATION_API_MOCK.navigateToResources).toHaveBeenCalledOnce();
  // navigating outside the webview should not affect the webview route
  expect(routing.read()).toBeUndefined();
  expect(PANEL_MOCK.reveal).not.toHaveBeenCalled();
});
