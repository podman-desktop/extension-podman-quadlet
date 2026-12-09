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
import { expect, test, vi, beforeEach, describe } from 'vitest';
import { RoutingApiImpl } from '/@/apis/routing-api-impl';
import type { RoutingService } from '/@/services/routing-service';

const ROUTING_SERVICE_MOCK: RoutingService = {
  read: vi.fn(),
  navigateToResources: vi.fn(),
  pushHistory: vi.fn(),
} as unknown as RoutingService;

function getRoutingApiImpl(): RoutingApiImpl {
  return new RoutingApiImpl({
    routing: ROUTING_SERVICE_MOCK,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('RoutingApiImpl#readRoute', () => {
  test('should delegate to RoutingService#read', async () => {
    vi.mocked(ROUTING_SERVICE_MOCK.read).mockReturnValue('/some-route');

    const api = getRoutingApiImpl();
    const result = await api.readRoute();

    expect(result).toStrictEqual('/some-route');
    expect(ROUTING_SERVICE_MOCK.read).toHaveBeenCalledOnce();
  });

  test('should propagate error from RoutingService#read', async () => {
    vi.mocked(ROUTING_SERVICE_MOCK.read).mockImplementation(() => {
      throw new Error('read failed');
    });

    const api = getRoutingApiImpl();

    await expect(api.readRoute()).rejects.toThrow('read failed');
  });
});

describe('RoutingApiImpl#navigateToResources', () => {
  test('should delegate to RoutingService#navigateToResources', async () => {
    vi.mocked(ROUTING_SERVICE_MOCK.navigateToResources).mockResolvedValue(undefined);

    const api = getRoutingApiImpl();
    await api.navigateToResources();

    expect(ROUTING_SERVICE_MOCK.navigateToResources).toHaveBeenCalledOnce();
  });
});

describe('RoutingApiImpl#pushHistory', () => {
  test('should delegate to RoutingService#pushHistory with correct arguments', async () => {
    vi.mocked(ROUTING_SERVICE_MOCK.pushHistory).mockResolvedValue(undefined);

    const api = getRoutingApiImpl();
    await api.pushHistory('/quadlets/details', 'Quadlets');

    expect(ROUTING_SERVICE_MOCK.pushHistory).toHaveBeenCalledExactlyOnceWith('/quadlets/details', 'Quadlets');
  });

  test('should propagate error from RoutingService#pushHistory', async () => {
    vi.mocked(ROUTING_SERVICE_MOCK.pushHistory).mockRejectedValue(new Error('push failed'));

    const api = getRoutingApiImpl();

    await expect(api.pushHistory('/route', 'label')).rejects.toThrow('push failed');
  });
});
