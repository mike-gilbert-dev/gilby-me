<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { labs } from '$lib/data/site';
	import SectionHead from './SectionHead.svelte';
	import LabCard from './LabCard.svelte';
</script>

<section class="labs" id="labs">
	<div class="wrap section-pad">
		<div class="reveal" use:reveal>
			<SectionHead
				eyebrow="Section 03 — Labs"
				note="Experiments, tools, data, and games — the space between design and development, built for the fun of building."
			>
				{#snippet title()}
					Small Projects.<br />Big <span class="accent-word">Curiosity.</span>
				{/snippet}
			</SectionHead>
		</div>

		{#if labs.length > 0}
			<div class="labs-grid">
				{#each labs as lab (lab.num)}
					<LabCard {lab} />
				{/each}
			</div>
		{:else}
			<div class="labs-empty reveal" use:reveal>
				<span class="empty-icon" aria-hidden="true">
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						><path
							d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"
						/><path d="M6.453 15h11.094" /><path d="M8.5 2h7" /></svg
					>
				</span>
				<span class="badge badge-secondary">Nothing published yet</span>
				<h3>No experiments to show yet</h3>
				<p>
					Nothing here is worth sharing at the moment. When an experiment is ready to stand on its
					own, this is where it lands.
				</p>
			</div>
		{/if}
	</div>
</section>

<style>
	.labs {
		/* Translucent so the dot grid shows through. */
		background: color-mix(in oklab, var(--muted) 50%, transparent);
		border-block: 1px solid var(--border);
	}

	/* Three equal cards, no offsets — reads as a clean grid. */
	.labs-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.5rem;
	}

	/* shadcn Empty: dashed border, centred icon, title and description. */
	.labs-empty {
		border: 1px dashed var(--border);
		border-radius: var(--radius-lg);
		background: var(--background);
		padding: 3rem 1.5rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 0.75rem;
	}
	@media (min-width: 768px) {
		.labs-empty {
			padding-block: 4rem;
		}
	}

	.empty-icon {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: var(--radius-lg);
		background: var(--muted);
		color: var(--foreground);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 0.25rem;
	}
	.empty-icon svg {
		width: 1.25rem;
		height: 1.25rem;
	}

	.labs-empty h3 {
		font-size: 1.125rem;
		line-height: 1.75rem;
		font-weight: 600;
		letter-spacing: -0.025em;
	}

	.labs-empty p {
		max-width: 46ch;
		font-size: 0.875rem;
		line-height: 1.5rem;
		color: var(--muted-foreground);
		text-wrap: balance;
	}

	@media (max-width: 980px) {
		.labs-grid {
			grid-template-columns: 1fr 1fr;
		}
		.labs-grid > :global(*:nth-child(3)) {
			grid-column: span 2;
		}
	}
	@media (max-width: 640px) {
		.labs-grid {
			grid-template-columns: 1fr;
		}
		.labs-grid > :global(*:nth-child(3)) {
			grid-column: span 1;
		}
	}
</style>
