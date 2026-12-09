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

import '@testing-library/jest-dom/vitest';

import { render } from '@testing-library/svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createRouteObject } from 'tinro/dist/tinro_lib';
import { routingAPI, saveRouterState } from '/@/api/client';
import RouteTest from '/@/lib/RouteTest.svelte';

type TinroRouteMeta = { url: string; params: Record<string, string> };

let capturedOnMeta: ((meta: TinroRouteMeta) => void) | undefined;

vi.mock(import('tinro/dist/tinro_lib'));
vi.mock(import('/@/api/client'));

beforeEach(() => {
  vi.resetAllMocks();
  capturedOnMeta = undefined;

  vi.mocked(saveRouterState).mockImplementation(() => {});
  // auto-mock is cleared by resetAllMocks — recreate the spy
  (routingAPI as unknown as Record<string, unknown>).pushHistory = vi.fn().mockResolvedValue(undefined);

  vi.mocked(createRouteObject).mockImplementation((opts: { onMeta: (meta: TinroRouteMeta) => void }) => {
    capturedOnMeta = opts.onMeta;
    return { update: vi.fn() } as unknown as ReturnType<typeof createRouteObject>;
  });
});

describe('Route', () => {
  test('should not push history when isAppMounted is false', () => {
    render(RouteTest, { props: { path: '/', breadcrumb: 'Quadlets', isAppMounted: false } });

    expect(capturedOnMeta).toBeDefined();
    capturedOnMeta!({ url: '/', params: {} });

    expect(saveRouterState).not.toHaveBeenCalled();
    expect(routingAPI.pushHistory).not.toHaveBeenCalled();
  });

  test('should save router state when isAppMounted is true', () => {
    render(RouteTest, { props: { path: '/', breadcrumb: 'Quadlets', isAppMounted: true } });

    capturedOnMeta!({ url: '/quadlets/details', params: { id: '123' } });

    expect(saveRouterState).toHaveBeenCalledWith({ url: '/quadlets/details' });
  });

  test('should push history when breadcrumb is defined and isAppMounted is true', () => {
    render(RouteTest, { props: { path: '/', breadcrumb: 'Quadlets', isAppMounted: true } });

    capturedOnMeta!({ url: '/quadlets/details', params: {} });

    expect(routingAPI.pushHistory).toHaveBeenCalledWith('/quadlets/details', 'Quadlets');
  });

  test('should not push history when breadcrumb is undefined', () => {
    render(RouteTest, { props: { path: '/quadlets/:id', isAppMounted: true } });

    capturedOnMeta!({ url: '/quadlets/123', params: { id: '123' } });

    expect(saveRouterState).toHaveBeenCalledWith({ url: '/quadlets/123' });
    expect(routingAPI.pushHistory).not.toHaveBeenCalled();
  });

  test('should deduplicate consecutive pushes for the same url', () => {
    render(RouteTest, { props: { path: '/', breadcrumb: 'Quadlets', isAppMounted: true } });

    capturedOnMeta!({ url: '/same-url', params: {} });
    capturedOnMeta!({ url: '/same-url', params: {} });

    expect(routingAPI.pushHistory).toHaveBeenCalledExactlyOnceWith('/same-url', 'Quadlets');
  });

  test('should push again when url changes', () => {
    render(RouteTest, { props: { path: '/', breadcrumb: 'Quadlets', isAppMounted: true } });

    capturedOnMeta!({ url: '/first', params: {} });
    capturedOnMeta!({ url: '/second', params: {} });

    expect(routingAPI.pushHistory).toHaveBeenCalledTimes(2);
    expect(routingAPI.pushHistory).toHaveBeenNthCalledWith(1, '/first', 'Quadlets');
    expect(routingAPI.pushHistory).toHaveBeenNthCalledWith(2, '/second', 'Quadlets');
  });
});
