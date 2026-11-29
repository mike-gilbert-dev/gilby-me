<script lang="ts">
	import { asset } from '$app/paths';
	import { navLinks, resume, type NavId } from '$lib/data/site';
	import ThemeToggle from './ThemeToggle.svelte';

	let scrolled = $state(false);
	let menuOpen = $state(false);
	let active = $state<NavId>('work');

	$effect(() => {
		const sections = navLinks
			.map(({ id }) => document.getElementById(id))
			.filter((el): el is HTMLElement => el !== null);

		// Scroll-spy is computed from raw scroll position rather than
		// IntersectionObserver transitions, which broke on jump-scrolls.
		const update = () => {
			scrolled = window.scrollY > 30;

			const line = window.scrollY + window.innerHeight * 0.45;
			let current: NavId = 'work';
			for (const section of sections) {
				const top = section.getBoundingClientRect().top + window.scrollY;
				if (line >= top) current = section.id as NavId;
			}
			active = current;
		};

		let frame: number | null = null;
		const onScroll = () => {
			if (frame !== null) return;
			frame = requestAnimationFrame(() => {
				update();
				frame = null;
			});
		};

		update();
		document.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', update);

		return () => {
			if (frame !== null) cancelAnimationFrame(frame);
			document.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', update);
		};
	});
</script>

<header class="site-nav" class:scrolled>
	<div class="wrap nav-inner">
		<a href="#top" class="brand">
			<span class="brand-mark">
				<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
					<circle cx="20" cy="20" r="19" stroke="currentColor" stroke-width="2" />
					<path
						d="M13 25V15l7 7 7-7v10"
						stroke="currentColor"
						stroke-width="2.4"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</span>
			<span>Mike Gilbert</span>
		</a>

		<nav class="primary-links" aria-label="Primary">
			{#each navLinks as link (link.id)}
				<a
					href="#{link.id}"
					class:active={active === link.id}
					aria-current={active === link.id ? 'true' : undefined}>{link.label}</a
				>
			{/each}
		</nav>

		<div class="nav-right">
			<a
				class="btn btn-outline btn-sm resume-link"
				href={asset(resume.file)}
				target="_blank"
				rel="noopener"
			>
				{resume.label}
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
			<ThemeToggle />
			<button
				class="btn btn-ghost btn-icon menu-btn"
				aria-label="Open menu"
				aria-expanded={menuOpen}
				onclick={() => (menuOpen = true)}
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></svg
				>
			</button>
		</div>
	</div>
</header>

<div class="mobile-menu" class:open={menuOpen} inert={!menuOpen}>
	<button
		class="btn btn-ghost btn-icon close-btn"
		aria-label="Close menu"
		onclick={() => (menuOpen = false)}
	>
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg
		>
	</button>
	{#each navLinks as link (link.id)}
		<a href="#{link.id}" onclick={() => (menuOpen = false)}>{link.label}</a>
	{/each}
	<a href={asset(resume.file)} target="_blank" rel="noopener" onclick={() => (menuOpen = false)}
		>{resume.label} ↗</a
	>
</div>

<style>
	/* shadcn site header: sticky bar, border + blur once scrolled. */
	.site-nav {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 500;
		background: transparent;
		border-bottom: 1px solid transparent;
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease;
	}
	.site-nav.scrolled {
		background: color-mix(in oklab, var(--background) 80%, transparent);
		backdrop-filter: blur(12px);
		border-color: var(--border);
	}

	.nav-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
		height: 3.5rem;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		font-weight: 600;
	}
	.brand-mark {
		width: 1.5rem;
		height: 1.5rem;
		flex: none;
	}
	.brand-mark svg {
		width: 100%;
		height: 100%;
		display: block;
	}

	.primary-links {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		margin-right: auto;
		margin-left: 1rem;
	}
	.primary-links a {
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--muted-foreground);
		transition: color 0.15s ease;
	}
	.primary-links a:hover,
	.primary-links a.active {
		color: var(--foreground);
	}

	.nav-right {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.menu-btn {
		display: none;
	}
	.menu-btn svg,
	.close-btn svg {
		width: 1.25rem;
		height: 1.25rem;
	}

	.mobile-menu {
		position: fixed;
		inset: 0;
		background: var(--background);
		z-index: 600;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 1.5rem;
		overflow: hidden;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.2s ease,
			visibility 0s linear 0.2s;
	}
	.mobile-menu.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.2s ease,
			visibility 0s linear 0s;
	}
	.mobile-menu a {
		font-size: 1.5rem;
		line-height: 2rem;
		font-weight: 600;
		letter-spacing: -0.025em;
		border-bottom: 1px solid var(--border);
		padding-block: 0.875rem;
	}
	.mobile-menu .close-btn {
		position: absolute;
		top: 0.625rem;
		right: 1rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.mobile-menu {
			transition: none;
		}
	}

	@media (max-width: 980px) {
		.primary-links,
		.resume-link {
			display: none;
		}
		.menu-btn {
			display: inline-flex;
		}
	}
</style>
