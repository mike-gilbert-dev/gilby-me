<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { site, socials } from '$lib/data/site';
	import Eyebrow from './Eyebrow.svelte';
	import SocialIcon from './SocialIcon.svelte';
</script>

<section class="contact" id="contact">
	<div class="wrap section-pad">
		<div class="reveal" use:reveal>
			<Eyebrow>Section 05 — Contact</Eyebrow>
		</div>

		<h2 class="contact-title reveal" use:reveal>
			Let's build<br /><span class="accent-word">something.</span>
		</h2>

		<!-- TODO: contact form goes here. There is deliberately no email
		     address on the site in the meantime — reach-outs go via the
		     social links below. -->

		<footer class="site-foot">
			<div class="foot-brand">&copy; {new Date().getFullYear()} {site.wordmark}</div>
			<div class="socials">
				{#each socials as social (social.id)}
					<!-- eslint-disable svelte/no-navigation-without-resolve -- external profile URLs only -->
					<a
						class="btn btn-ghost btn-icon"
						href={social.href}
						aria-label={social.label}
						target={social.href.startsWith('http') ? '_blank' : undefined}
						rel={social.href.startsWith('http') ? 'noopener' : undefined}
					>
						<SocialIcon id={social.id} />
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{/each}
			</div>
		</footer>
	</div>
</section>

<style>
	.contact {
		/* Translucent so the dot grid shows through. */
		background: color-mix(in oklab, var(--muted) 50%, transparent);
		border-top: 1px solid var(--border);
	}

	.contact-title {
		margin-top: 1rem;
		font-weight: 700;
		line-height: 1;
		font-size: clamp(2.25rem, 6vw, 3.75rem);
		letter-spacing: -0.04em;
	}
	.contact-title .accent-word {
		color: var(--brand);
	}

	.site-foot {
		border-top: 1px solid var(--border);
		margin-top: 4rem;
		padding-top: 1.5rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.foot-brand {
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}

	.socials {
		display: flex;
		gap: 0.25rem;
	}
</style>
