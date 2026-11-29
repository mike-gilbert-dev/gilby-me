<script lang="ts">
	import { resolve } from '$app/paths';
	import { site } from '$lib/data/site';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import DoubloonCays from '$lib/components/labs/DoubloonCays.svelte';
	import ChordLab from '$lib/components/labs/ChordLab.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lab = $derived(data.lab);
</script>

<svelte:head>
	<title>{lab.title} — {site.name}</title>
	<meta name="description" content={lab.description} />
	<meta property="og:title" content="{lab.title} — {site.name}" />
	<meta property="og:description" content={lab.description} />
	<meta property="og:type" content="website" />
</svelte:head>

<header class="wrap lab-bar">
	<a href="{resolve('/')}#labs" class="btn btn-ghost btn-sm">
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg
		>
		Back to {site.wordmark}
	</a>
	<ThemeToggle />
</header>

<main class="wrap lab-main">
	<div class="lab-head">
		<div>
			<span class="badge badge-outline">LAB / {lab.num}</span>
			<h1>{lab.title}</h1>
		</div>
		<p>{lab.description}</p>
	</div>

	{#if lab.slug === 'doubloon-cays'}
		<DoubloonCays />
	{:else if lab.slug === 'chord-lab'}
		<ChordLab />
	{/if}
</main>

<style>
	.lab-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 1rem;
	}
	.lab-main {
		padding-bottom: 4rem;
	}
	.lab-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem 2rem;
		margin: 1rem 0 1.5rem;
	}
	.lab-head > div {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}
	h1 {
		font-size: 2.25rem;
		line-height: 2.5rem;
		font-weight: 700;
		letter-spacing: -0.025em;
	}
	@media (min-width: 768px) {
		h1 {
			font-size: 3rem;
			line-height: 1;
		}
	}
	.lab-head p {
		max-width: 52ch;
		color: var(--muted-foreground);
		text-wrap: balance;
	}
</style>
