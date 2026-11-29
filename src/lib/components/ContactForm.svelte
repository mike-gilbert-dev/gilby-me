<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	const MAX = 5000;

	let name = $state('');
	let email = $state('');
	let message = $state('');
	let loadedAt = $state(Date.now());
	let status = $state<'idle' | 'sending' | 'sent' | 'error'>('idle');
	let error = $state('');
	let sentTo = $state({ name: '', email: '' });

	// Result of a no-JavaScript submission, which redirects back here.
	const fallback = $derived(page.url.searchParams.get('contact'));

	onMount(() => (loadedAt = Date.now()));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (status === 'sending') return;
		const form = e.currentTarget as HTMLFormElement;
		status = 'sending';
		error = '';
		try {
			const res = await fetch('/api/contact', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name,
					email,
					message,
					company: (form.elements.namedItem('company') as HTMLInputElement).value,
					t: loadedAt
				})
			});
			const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
			if (res.ok && body.ok) {
				sentTo = { name, email };
				name = email = message = '';
				status = 'sent';
			} else {
				error = body.error ?? 'Something went wrong. Please try again.';
				status = 'error';
			}
		} catch {
			error = 'Network problem. Check your connection and try again.';
			status = 'error';
		}
	}

	function reset() {
		status = 'idle';
		loadedAt = Date.now();
	}
</script>

<div class="card form-card">
	{#if status === 'sent' || fallback === 'sent'}
		<div class="done" role="status">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg
			>
			<h3>Message sent</h3>
			<p>
				{#if sentTo.name}
					Thanks, {sentTo.name}. I'll reply to {sentTo.email}.
				{:else}
					Thanks for reaching out. I'll reply to the address you gave.
				{/if}
			</p>
			{#if status === 'sent'}
				<button type="button" class="btn btn-outline" onclick={reset}>Send another</button>
			{/if}
		</div>
	{:else}
		<form method="POST" action="/api/contact" onsubmit={submit}>
			<div class="row">
				<div class="field">
					<label for="cf-name">Name</label>
					<input
						id="cf-name"
						name="name"
						autocomplete="name"
						required
						maxlength="100"
						bind:value={name}
					/>
				</div>
				<div class="field">
					<label for="cf-email">Email</label>
					<input
						id="cf-email"
						name="email"
						type="email"
						autocomplete="email"
						required
						maxlength="200"
						bind:value={email}
					/>
				</div>
			</div>
			<div class="field">
				<div class="label-row">
					<label for="cf-message">Message</label>
					<span class="count" class:warn={message.length > MAX * 0.9}
						>{message.length.toLocaleString()} / {MAX.toLocaleString()}</span
					>
				</div>
				<textarea
					id="cf-message"
					name="message"
					rows="6"
					required
					minlength="10"
					maxlength={MAX}
					placeholder="A project, a role, or just a hello."
					bind:value={message}></textarea>
			</div>

			<!-- Honeypot: invisible to people, tempting to bots. -->
			<div class="hp" aria-hidden="true">
				<label for="cf-company">Company</label>
				<input id="cf-company" name="company" tabindex="-1" autocomplete="off" />
			</div>
			<input type="hidden" name="t" value={loadedAt} />

			{#if status === 'error' || fallback === 'error' || fallback === 'limited'}
				<p class="err" role="alert">
					{error ||
						(fallback === 'limited'
							? 'Too many messages from your connection. Please try again later.'
							: "Your message couldn't be sent. Please try again.")}
				</p>
			{/if}

			<div class="foot">
				<p class="fine">Your message comes straight to my inbox. I never share your details.</p>
				<button class="btn btn-lg" disabled={status === 'sending'}>
					{#if status === 'sending'}
						<svg
							class="spin"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.22-8.56" /></svg
						>
						Sending…
					{:else}
						Send message
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg
						>
					{/if}
				</button>
			</div>
		</form>
	{/if}
</div>

<style>
	.form-card {
		gap: 0;
	}
	form {
		display: grid;
		gap: 1.25rem;
	}
	.row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}
	.field {
		display: grid;
		gap: 0.5rem;
	}
	label {
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1;
	}
	.label-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
	}
	.count {
		font:
			400 0.75rem 'Geist Mono',
			ui-monospace,
			monospace;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}
	.count.warn {
		color: var(--destructive);
	}
	/* shadcn Input / Textarea */
	input,
	textarea {
		width: 100%;
		border: 1px solid var(--input);
		border-radius: var(--radius-md);
		background: transparent;
		padding: 0.5rem 0.75rem;
		font: inherit;
		font-size: 1rem;
		color: inherit;
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}
	input {
		height: 2.5rem;
	}
	textarea {
		min-height: 9rem;
		resize: vertical;
		line-height: 1.5;
	}
	input::placeholder,
	textarea::placeholder {
		color: var(--muted-foreground);
	}
	input:focus-visible,
	textarea:focus-visible {
		border-color: var(--ring);
	}
	@media (min-width: 768px) {
		input,
		textarea {
			font-size: 0.875rem;
		}
	}
	.hp {
		position: absolute;
		left: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	.err {
		font-size: 0.875rem;
		color: var(--destructive);
		background: color-mix(in oklab, var(--destructive) 8%, transparent);
		border: 1px solid color-mix(in oklab, var(--destructive) 30%, transparent);
		border-radius: var(--radius-md);
		padding: 0.625rem 0.75rem;
	}
	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.fine {
		font-size: 0.8125rem;
		color: var(--muted-foreground);
		max-width: 34ch;
	}
	.btn:disabled {
		opacity: 0.6;
		pointer-events: none;
	}
	.spin {
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.spin {
			animation: none;
		}
	}
	.done {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
		padding: 1rem 0;
	}
	.done svg {
		width: 2.5rem;
		height: 2.5rem;
		padding: 0.5rem;
		border-radius: 999px;
		color: var(--brand);
		background: color-mix(in oklab, var(--brand) 12%, transparent);
	}
	.done h3 {
		font-size: 1.25rem;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.done p {
		color: var(--muted-foreground);
	}
	@media (max-width: 560px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
		}
		.foot .btn {
			width: 100%;
		}
	}
</style>
