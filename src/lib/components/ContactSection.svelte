<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { site, socials } from '$lib/data/site';
	import Eyebrow from './Eyebrow.svelte';
	import SocialIcon from './SocialIcon.svelte';
	import ContactForm from './ContactForm.svelte';
</script>

<section class="contact" id="contact">
	<div class="wrap section-pad">
		<div class="reveal" use:reveal>
			<Eyebrow>Section 05 — Contact</Eyebrow>
		</div>

		<h2 class="contact-title reveal" use:reveal>
			Let's build<br /><span class="accent-word">something.</span>
		</h2>

		<div class="contact-grid">
			<p class="contact-lede reveal" use:reveal>
				Have a project in mind, a role to talk about, or just want to say hello? Send a note and it
				comes straight to my inbox. I'll reply by email.
			</p>
			<div class="reveal" use:reveal>
				<ContactForm />
			</div>
		</div>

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

	.contact-grid {
		margin-top: 2.5rem;
		display: grid;
		gap: 2rem;
		align-items: start;
	}
	@media (min-width: 900px) {
		.contact-grid {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
			gap: 4rem;
		}
	}
	.contact-lede {
		max-width: 40ch;
		color: var(--muted-foreground);
		font-size: 1.125rem;
		line-height: 1.6;
		text-wrap: pretty;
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
