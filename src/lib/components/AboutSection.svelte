<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { asset } from '$app/paths';
	import { site, skills, resume } from '$lib/data/site';
	import SectionHead from './SectionHead.svelte';
</script>

<section id="about">
	<div class="wrap section-pad">
		<div class="reveal" use:reveal>
			<SectionHead eyebrow="Section 04 — About" />
		</div>

		<div class="about-grid">
			<div class="reveal" use:reveal>
				<p class="about-lede">
					Working at the intersection of <span class="accent-word">design</span> and
					<span class="accent-word">code.</span>
				</p>
				<p class="about-copy">
					Mike Gilbert is a designer and developer based in Baltimore, working on the web team at
					Inside Lacrosse, where he moves between building the product and shaping the editorial
					work that runs on it.
				</p>
				<p class="about-copy">
					Outside of that, he builds CollegeSoccer.io independently — concept, design, and
					engineering — and keeps a running list of smaller experiments in Labs, because building
					things he's curious about is half the point.
				</p>

				<a class="btn btn-lg resume-cta" href={asset(resume.file)} target="_blank" rel="noopener">
					View Resume ↗
				</a>
			</div>

			<div class="reveal" use:reveal>
				<div class="skills-table">
					{#each skills as group (group.label)}
						<div class="skills-row">
							<span class="col-label">{group.label}</span>
							<span class="col-items">
								{#each group.items as item (item)}
									<span class="badge badge-secondary">{item}</span>
								{/each}
							</span>
						</div>
					{/each}
				</div>

				<div class="about-location">
					<svg
						class="pin"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path
							d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
						/>
						<circle cx="12" cy="10" r="3" />
					</svg>
					<span>{site.location}</span>
				</div>
			</div>
		</div>
	</div>
</section>

<style>
	.about-grid {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		gap: 3rem;
	}
	@media (min-width: 1024px) {
		.about-grid {
			gap: 4rem;
		}
	}

	.about-lede {
		font-size: 1.5rem;
		line-height: 2rem;
		font-weight: 600;
		letter-spacing: -0.025em;
		max-width: 28ch;
	}
	@media (min-width: 768px) {
		.about-lede {
			font-size: 1.875rem;
			line-height: 2.25rem;
		}
	}
	.about-lede .accent-word {
		color: var(--brand);
	}

	/* shadcn typography p: leading-7, mt-6. */
	.about-copy {
		margin-top: 1.5rem;
		color: var(--muted-foreground);
		max-width: 60ch;
		line-height: 1.75rem;
	}
	.about-copy + .about-copy {
		margin-top: 1rem;
	}

	.resume-cta {
		margin-top: 2rem;
	}

	.skills-table {
		border: 1px solid var(--border);
		border-radius: var(--radius-xl);
		overflow: hidden;
	}
	.skills-row {
		display: grid;
		grid-template-columns: 110px 1fr;
		gap: 1rem;
		padding: 1rem;
		border-bottom: 1px solid var(--border);
		align-items: baseline;
	}
	.skills-row:last-child {
		border-bottom: none;
	}
	.col-label {
		font-size: 0.875rem;
		font-weight: 500;
	}
	.col-items {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.about-location {
		margin-top: 1.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}
	.pin {
		width: 1rem;
		height: 1rem;
		flex: none;
	}

	@media (max-width: 980px) {
		.about-grid {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 480px) {
		.skills-row {
			grid-template-columns: 1fr;
			gap: 0.5rem;
		}
	}
</style>
