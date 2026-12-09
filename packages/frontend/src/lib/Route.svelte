<script lang="ts">
import { createRouteObject } from 'tinro/dist/tinro_lib';
import type { TinroRouteMeta } from 'tinro';
import { saveRouterState, routingAPI } from '../api/client';

/**
 * Route component.
 *
 * This component is used to define a route in the application, to where a component / page should be rendered.
 */

export let path = '/*';
export let fallback = false;
export let redirect = false;
export let firstmatch = false;
export let breadcrumb: string | undefined = undefined;

export let isAppMounted: boolean = false;

let showContent = false;
let params: Record<string, string> = {};
let meta: TinroRouteMeta = {} as TinroRouteMeta;

let lastPushedUrl: string | undefined = undefined;

const route = createRouteObject({
  fallback,
  onShow() {
    showContent = true;
  },
  onHide() {
    showContent = false;
  },
  onMeta(newMeta: TinroRouteMeta) {
    meta = newMeta;
    params = meta.params;

    if (isAppMounted) {
      saveRouterState({ url: newMeta.url });
      if (breadcrumb && newMeta.url !== lastPushedUrl) {
        lastPushedUrl = newMeta.url;
        routingAPI.pushHistory(newMeta.url, breadcrumb).catch(console.error);
      }
    }
  },
});

$: route.update({
  path,
  redirect,
  firstmatch,
  breadcrumb,
});
</script>

{#if showContent}
  <slot params={params} meta={meta} />
{/if}
