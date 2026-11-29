<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { interactiveMotionAllowed } from '$lib/actions/motion';
	import Eyebrow from './Eyebrow.svelte';

	let nameEl = $state<HTMLHeadingElement | null>(null);

	// Subtle pointer parallax on the name only — no parallax background.
	$effect(() => {
		if (!interactiveMotionAllowed() || !nameEl) return;

		const node = nameEl;
		let frame: number | null = null;

		const onMove = (event: MouseEvent) => {
			const x = (event.clientX / window.innerWidth - 0.5) * 14;
			const y = (event.clientY / window.innerHeight - 0.5) * 10;
			if (frame !== null) return;
			frame = requestAnimationFrame(() => {
				node.style.transform = `translate(${x}px, ${y}px)`;
				frame = null;
			});
		};

		window.addEventListener('mousemove', onMove);
		return () => {
			if (frame !== null) cancelAnimationFrame(frame);
			window.removeEventListener('mousemove', onMove);
			node.style.transform = '';
		};
	});
</script>

<section class="hero">
	<div class="wrap">
		<div class="hero-top">
			<Eyebrow>Designer + Developer + Builder</Eyebrow>
		</div>

		<h1 class="hero-name" bind:this={nameEl}>Mike<br />Gilbert</h1>

		<div class="hero-foot">
			<p class="hero-desc reveal" use:reveal>
				I design visual identities, build digital products, and experiment with ideas on the web.
			</p>
			<div class="hero-cta-row reveal" use:reveal>
				<a href="#work" class="btn btn-lg">
					Explore the work
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg
					>
				</a>
				<a href="#labs" class="btn btn-outline btn-lg">See labs</a>
			</div>
		</div>
	</div>
</section>

<style>
	.hero {
		position: relative;
		padding-top: 8rem;
		padding-bottom: 4rem;
		overflow: hidden;
	}
	@media (min-width: 768px) {
		.hero {
			padding-top: 10rem;
			padding-bottom: 6rem;
		}
	}

	.hero-top {
		display: flex;
		margin-bottom: 1.25rem;
	}

	.hero-name {
		font-weight: 700;
		line-height: 1;
		font-size: clamp(3rem, 9vw, 5.5rem);
		letter-spacing: -0.04em;
	}

	.hero-foot {
		display: grid;
		grid-template-columns: 1.15fr 0.85fr;
		gap: 2.5rem;
		margin-top: 2rem;
		align-items: end;
	}

	/* shadcn typography "lead". */
	.hero-desc {
		font-size: 1.25rem;
		line-height: 1.75rem;
		color: var(--muted-foreground);
		max-width: 38ch;
		text-wrap: balance;
	}

	.hero-cta-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	@media (max-width: 640px) {
		.hero-foot {
			grid-template-columns: 1fr;
			gap: 1.5rem;
		}
		.hero-desc {
			font-size: 1.125rem;
		}
	}
</style>
