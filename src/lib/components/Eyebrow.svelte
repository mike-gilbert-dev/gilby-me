<script lang="ts">
	type Props = { children: import('svelte').Snippet };
	let { children }: Props = $props();
</script>

<!-- shadcn outline Badge. -->
<span class="badge badge-outline">{@render children()}</span>
