<script lang="ts">
	import { prefersReducedMotion } from '$lib/actions/motion';
	import type { GalleryPiece } from '$lib/data/site';

	type Props = {
		pieces: GalleryPiece[];
		index: number;
		onClose: () => void;
		onNavigate: (index: number) => void;
	};
	let { pieces, index, onClose, onNavigate }: Props = $props();

	let dialog = $state<HTMLDivElement | null>(null);

	const piece = $derived(pieces[index]);
	const multiple = $derived(pieces.length > 1);
	const reduced = prefersReducedMotion();

	function go(step: number) {
		onNavigate((index + step + pieces.length) % pieces.length);
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose();
			return;
		}

		if (event.key === 'ArrowLeft' && multiple) {
			event.preventDefault();
			go(-1);
			return;
		}

		if (event.key === 'ArrowRight' && multiple) {
			event.preventDefault();
			go(1);
			return;
		}

		// Keep Tab inside the dialog while it is open.
		if (event.key !== 'Tab' || !dialog) return;

		const focusable = dialog.querySelectorAll<HTMLElement>(
			'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
		);
		if (focusable.length === 0) return;

		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		const active = document.activeElement;

		if (event.shiftKey && (active === first || !dialog.contains(active))) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		}
	}

	$effect(() => {
		// Lock scroll, compensating for the scrollbar so the page doesn't shift.
		const gutter = window.innerWidth - document.documentElement.clientWidth;
		const prevOverflow = document.body.style.overflow;
		const prevPadding = document.body.style.paddingRight;
		document.body.style.overflow = 'hidden';
		if (gutter > 0) document.body.style.paddingRight = `${gutter}px`;

		dialog?.focus();

		return () => {
			document.body.style.overflow = prevOverflow;
			document.body.style.paddingRight = prevPadding;
		};
	});
</script>

<svelte:window onkeydown={onKeydown} />

<!-- Backdrop. Clicking it closes; the panel stops propagation.
     Pointer-only convenience: keyboard users close via Escape or the
     focusable Close button, so no key handler belongs on the backdrop. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
	class="backdrop"
	class:animate={!reduced}
	role="presentation"
	onclick={onClose}
	onwheel={(event) => event.preventDefault()}
>
	<div
		class="panel"
		bind:this={dialog}
		role="dialog"
		aria-modal="true"
		aria-label="{piece.name} — {piece.category}"
		tabindex="-1"
		onclick={(event) => event.stopPropagation()}
	>
		<div class="panel-head">
			<span class="counter">{String(index + 1).padStart(2, '0')} / {pieces.length}</span>
			<button class="close" onclick={onClose} aria-label="Close">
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
		</div>

		<!-- Shows the high-res variant when one exists. Auto sizing means the
		     image never scales past its own resolution, so it stays sharp. -->
		<div class="plate">
			<img src={piece.large ?? piece.src} alt={piece.alt} />
		</div>

		<div class="panel-foot">
			<div class="meta">
				<span class="name">{piece.name}</span>
				<span class="cat">{piece.category}</span>
			</div>

			{#if multiple}
				<div class="nav">
					<button
						class="btn btn-outline btn-icon"
						onclick={() => go(-1)}
						aria-label="Previous piece"
					>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg
						>
					</button>
					<button class="btn btn-outline btn-icon" onclick={() => go(1)} aria-label="Next piece">
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg
						>
					</button>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	/* shadcn Dialog: black/50 overlay, bordered background panel. */
	.backdrop {
		position: fixed;
		inset: 0;
		/* Below the custom cursor (999). */
		z-index: 900;
		background: rgb(0 0 0 / 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		overflow: auto;
	}
	.backdrop.animate {
		animation: fade 0.2s ease both;
	}

	.panel {
		background: var(--background);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow:
			0 10px 15px -3px rgb(0 0 0 / 0.1),
			0 4px 6px -4px rgb(0 0 0 / 0.1);
		padding: 1.5rem;
		max-width: min(100%, 880px);
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.panel:focus {
		outline: none;
	}
	.backdrop.animate .panel {
		animation: zoom 0.2s ease both;
	}

	.panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.counter {
		font-size: 0.875rem;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	.close {
		border-radius: var(--radius-sm);
		opacity: 0.7;
		transition: opacity 0.15s ease;
		display: flex;
	}
	.close:hover {
		opacity: 1;
	}
	.close svg {
		width: 1rem;
		height: 1rem;
	}

	.plate {
		background: var(--muted);
		border-radius: var(--radius-md);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: clamp(0.75rem, 3vw, 1.5rem);
	}

	/* No upscaling: renders at intrinsic resolution, shrinking only when the
	   viewport demands it. */
	.plate img {
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 72vh;
		border-radius: var(--radius-sm);
	}

	.panel-foot {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1.25rem;
		flex-wrap: wrap;
	}

	.meta {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.meta .name {
		font-size: 1.125rem;
		line-height: 1.75rem;
		font-weight: 600;
	}
	.meta .cat {
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}

	.nav {
		display: flex;
		gap: 0.5rem;
	}
	.nav svg {
		width: 1rem;
		height: 1rem;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes zoom {
		from {
			opacity: 0;
			transform: scale(0.95);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.backdrop,
		.panel {
			animation: none;
		}
		.close {
			transition: none;
		}
	}
</style>
