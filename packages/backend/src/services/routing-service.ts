/**
 * @author axel7083
 */
import type { AsyncInit } from '/@/utils/async-init';
import type { Disposable, WebviewPanel, navigation as NavigationApi } from '@podman-desktop/api';
import { Publisher } from '/@/utils/publisher';
import { Messages } from '@podman-desktop/quadlet-extension-core-api';
import type {
  ProviderContainerConnectionIdentifierInfo,
  QuadletType,
} from '@podman-desktop/quadlet-extension-core-api';

interface Dependencies {
  panel: WebviewPanel;
  navigation: typeof NavigationApi;
}

export class RoutingService extends Publisher<string | undefined> implements Disposable, AsyncInit {
  #route: string | undefined = undefined;
  #historyListener: Disposable | undefined = undefined;

  constructor(protected dependencies: Dependencies) {
    super(dependencies.panel.webview, Messages.ROUTE_UPDATE, () => this.#route);
  }

  async init(): Promise<void> {
    this.#historyListener = this.dependencies.navigation.onDidNavigateToHistoryEntry(({ id }) => {
      this.write(id).catch(console.error);
    });
  }

  /**
   * This function return the route, and reset it.
   * Meaning after read the route is undefined
   */
  public read(): string | undefined {
    const result: string | undefined = this.#route;
    this.#route = undefined;
    return result;
  }

  protected async write(route: string): Promise<void> {
    // update the route
    this.#route = route;
    // notify
    this.notify();
    // reveal
    this.dependencies.panel.reveal();
  }

  async openQuadletCompose(filepath: string): Promise<void> {
    const search = new URLSearchParams({
      filepath,
    });
    return this.write(`/quadlets/compose?${search.toString()}`);
  }

  async openQuadletGenerate(
    provider: ProviderContainerConnectionIdentifierInfo,
    quadletType: QuadletType,
    resourceId: string,
  ): Promise<void> {
    const search = new URLSearchParams({
      providerId: provider.providerId,
      connection: provider.name,
      resourceId,
      quadletType,
    });
    return this.write(`/quadlets/generate?${search.toString()}`);
  }

  /**
   * Navigate to the Podman Desktop Resources page
   */
  async navigateToResources(): Promise<void> {
    return this.dependencies.navigation.navigateToResources();
  }

  async pushHistory(route: string, label: string): Promise<void> {
    return this.dependencies.navigation.pushHistoryEntry({ id: route, label });
  }

  override dispose(): void {
    super.dispose();
    this.#historyListener?.dispose();
    this.#historyListener = undefined;
    this.#route = undefined;
  }
}
