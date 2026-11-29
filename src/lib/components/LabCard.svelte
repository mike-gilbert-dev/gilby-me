<script lang="ts">
	import { resolve } from '$app/paths';
	import { reveal } from '$lib/actions/reveal';
	import { tilt } from '$lib/actions/tilt';
	import type { Lab } from '$lib/data/site';
	import FieldGridCanvas from './FieldGridCanvas.svelte';

	let { lab }: { lab: Lab } = $props();
</script>

<article class="card lab-card reveal" data-cursor={lab.cursor} use:reveal use:tilt>
	<div>
		<div class="lab-num">LAB / <b>{lab.num}</b></div>
		<h3 class="lab-title">
			{#if lab.slug}
				<!-- Stretched link: the whole card is clickable. -->
				<a class="lab-link" href={resolve('/labs/[slug]', { slug: lab.slug })}>{lab.title}</a>
			{:else}
				{lab.title}
			{/if}
		</h3>
		<p class="lab-desc">{lab.description}</p>
	</div>

	{#if lab.canvas}
		<FieldGridCanvas />
	{:else if lab.tags}
		<div class="lab-tags">
			{#each lab.tags as tag (tag)}
				<span class="badge badge-secondary">{tag}</span>
			{/each}
		</div>
	{/if}

	{#if lab.slug}
		<span class="lab-play" aria-hidden="true"
			>Play
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg
			></span
		>
	{/if}
</article>

<style>
	.lab-card {
		position: relative;
		min-height: 300px;
		justify-content: space-between;
		transition:
			transform 0.25s ease,
			box-shadow 0.2s ease;
		transform-style: preserve-3d;
		will-change: transform;
	}
	.lab-card:hover {
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	.lab-num {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--muted-foreground);
	}
	.lab-num b {
		color: var(--foreground);
		font-weight: 500;
	}

	.lab-title {
		font-size: 1.25rem;
		line-height: 1.75rem;
		font-weight: 600;
		letter-spacing: -0.025em;
		margin-top: 1rem;
	}

	.lab-desc {
		font-size: 0.875rem;
		line-height: 1.5rem;
		color: var(--muted-foreground);
		margin-top: 0.5rem;
		max-width: 40ch;
	}

	.lab-link::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	.lab-link:focus-visible {
		box-shadow: none;
	}
	.lab-card:has(.lab-link:focus-visible) {
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
	}

	.lab-play {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--brand);
	}
	.lab-play svg {
		width: 1rem;
		height: 1rem;
		transition: transform 0.2s ease;
	}
	.lab-card:hover .lab-play svg {
		transform: translateX(3px);
	}

	.lab-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.lab-card {
			transition: box-shadow 0.2s ease;
		}
	}
</style>
