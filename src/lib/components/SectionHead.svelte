<script lang="ts">
	import Eyebrow from './Eyebrow.svelte';

	type Props = {
		eyebrow: string;
		/** Title snippet so sections can place the accent word and line breaks. */
		title?: import('svelte').Snippet;
		note?: string;
	};
	let { eyebrow, title, note }: Props = $props();
</script>

<div class="section-head">
	<div class="head-main">
		<Eyebrow>{eyebrow}</Eyebrow>
		{#if title}
			<h2 class="section-title">{@render title()}</h2>
		{/if}
	</div>
	{#if note}
		<p class="section-note">{note}</p>
	{/if}
</div>

<style>
	.section-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 1.5rem;
		margin-bottom: 2.5rem;
		flex-wrap: wrap;
	}

	.head-main {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}

	/* shadcn typography h2. */
	.section-title {
		font-size: 1.875rem;
		line-height: 2.25rem;
		font-weight: 600;
		letter-spacing: -0.025em;
	}
	@media (min-width: 768px) {
		.section-title {
			font-size: 2.25rem;
			line-height: 2.5rem;
		}
	}

	.section-note {
		max-width: 42ch;
		color: var(--muted-foreground);
		font-size: 0.875rem;
		line-height: 1.5rem;
		text-wrap: balance;
	}
	@media (min-width: 768px) {
		.section-note {
			font-size: 1rem;
		}
	}

	/* Accent words are passed in by the parent via the title snippet. */
	.section-title :global(.accent-word) {
		color: var(--brand);
	}

	@media (max-width: 640px) {
		.section-head {
			align-items: flex-start;
		}
	}
</style>
