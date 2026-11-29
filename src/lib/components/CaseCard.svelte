<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import type { CaseStudy } from '$lib/data/site';

	let { study }: { study: CaseStudy } = $props();
</script>

<!-- The two case cards are deliberately parallel: same structure,
     same shadcn Card treatment. -->
<article
	class="card case-card reveal"
	class:case-il={study.theme === 'il'}
	class:case-csio={study.theme === 'csio'}
	use:reveal
>
	<div class="case-top">
		{#if study.logo}
			<span class="case-avatar"><img class="case-logo" src={study.logo} alt="" /></span>
		{:else if study.monogram}
			<span class="case-avatar case-monogram" aria-hidden="true">{study.monogram}</span>
		{/if}
		<span class="badge badge-secondary case-index">{study.index}</span>
	</div>

	<div class="case-body">
		<span class="case-eyebrow">{study.eyebrow}</span>
		<h3 class="case-title">{study.title[0]} {study.title[1]}</h3>
		<p class="case-sub" class:wide={!study.features}>{study.description}</p>

		<div class="stat-row">
			{#each study.stats as stat (stat.label)}
				<div>
					<span class="stat-num">{stat.value}</span>
					<span class="stat-label">{stat.label}</span>
				</div>
			{/each}
		</div>

		{#if study.features}
			<div class="feature-panel">
				{#each study.features as feature (feature.label)}
					<div class="row">
						<span>{feature.label}</span>
						<span class="badge badge-secondary">{feature.pill}</span>
					</div>
				{/each}
			</div>
		{/if}

		<!-- Always an absolute external URL, never an internal route. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={study.href} target="_blank" rel="noopener" class="btn btn-outline btn-sm case-link">
			{study.linkLabel}
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"><path d="M7 7h10v10" /><path d="M7 17 17 7" /></svg
			>
		</a>
	</div>
</article>

<style>
	.case-card {
		justify-content: space-between;
		min-height: 480px;
	}

	.case-top {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.75rem;
	}

	/* shadcn Avatar. */
	.case-avatar {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 9999px;
		background: var(--muted);
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		overflow: hidden;
	}
	.case-logo {
		width: 1.5rem;
		height: 1.5rem;
	}
	.case-monogram {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--foreground);
	}

	.case-index {
		text-transform: capitalize;
	}

	.case-body {
		display: flex;
		flex-direction: column;
		margin-top: auto;
	}

	.case-eyebrow {
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}

	.case-title {
		font-size: 1.5rem;
		line-height: 2rem;
		font-weight: 600;
		letter-spacing: -0.025em;
		margin-top: 0.25rem;
	}
	@media (min-width: 768px) {
		.case-title {
			font-size: 1.875rem;
			line-height: 2.25rem;
		}
	}

	.case-sub {
		font-size: 0.875rem;
		line-height: 1.5rem;
		color: var(--muted-foreground);
		max-width: 52ch;
		margin-top: 0.75rem;
		text-wrap: pretty;
	}
	.case-sub.wide {
		max-width: 64ch;
	}

	.stat-row {
		display: flex;
		gap: 2rem;
		margin-top: 1.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--border);
		flex-wrap: wrap;
	}
	.stat-row div {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.stat-num {
		font-size: 1.5rem;
		line-height: 2rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		font-variant-numeric: tabular-nums;
	}
	.stat-label {
		font-size: 0.75rem;
		line-height: 1rem;
		color: var(--muted-foreground);
	}

	.feature-panel {
		margin-top: 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
	}
	.feature-panel .row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.875rem;
		padding: 0.625rem 1rem;
		border-bottom: 1px solid var(--border);
	}
	.feature-panel .row:last-child {
		border-bottom: none;
	}

	.case-link {
		margin-top: 1.5rem;
	}

	@media (max-width: 980px) {
		.case-card {
			min-height: 400px;
		}
	}
	@media (max-width: 640px) {
		.stat-row {
			gap: 1.25rem;
		}
	}
</style>
