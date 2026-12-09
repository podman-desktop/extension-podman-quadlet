<script lang="ts">
  import Route from './Route.svelte';

  export let path = '/*';
  export let fallback = false;
  export let redirect = false;
  export let firstmatch = false;
  export let breadcrumb: string | undefined = undefined;
  export let isAppMounted = false;
</script>

<Route {path} {fallback} {redirect} {firstmatch} {breadcrumb} {isAppMounted}>
  <slot />
</Route>
