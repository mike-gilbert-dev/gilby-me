<script lang="ts">
	import { theme, type ThemeMode } from '$lib/theme.svelte';

	const options: { value: ThemeMode; label: string }[] = [
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' },
		{ value: 'system', label: 'System' }
	];

	let open = $state(false);
	let root = $state<HTMLDivElement | null>(null);
	let trigger = $state<HTMLButtonElement | null>(null);

	function choose(mode: ThemeMode) {
		theme.set(mode);
		open = false;
		trigger?.focus();
	}

	function onMenuKeydown(event: KeyboardEvent) {
		const items = [...(root?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
		const index = items.indexOf(document.activeElement as HTMLButtonElement);

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			const step = event.key === 'ArrowDown' ? 1 : -1;
			items[(index + step + items.length) % items.length]?.focus();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			open = false;
			trigger?.focus();
		} else if (event.key === 'Tab') {
			open = false;
		}
	}

	// Close on any click outside the menu.
	$effect(() => {
		if (!open) return;
		const onPointer = (event: PointerEvent) => {
			if (!root?.contains(event.target as Node)) open = false;
		};
		document.addEventListener('pointerdown', onPointer);
		// Focus the selected item once the menu has rendered.
		root?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
		return () => document.removeEventListener('pointerdown', onPointer);
	});
</script>

<div class="theme-toggle" bind:this={root}>
	<button
		bind:this={trigger}
		class="btn btn-ghost btn-icon"
		aria-label="Change theme"
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<!-- Sun in light mode, moon in dark: driven by the .dark class so the
		     icon is right on first paint, before hydration. -->
		<svg
			class="icon-sun"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2m-7.07-14.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
			/>
		</svg>
		<svg
			class="icon-moon"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
		</svg>
	</button>

	{#if open}
		<div class="menu" role="menu" aria-label="Theme" tabindex="-1" onkeydown={onMenuKeydown}>
			{#each options as option (option.value)}
				<button
					class="item"
					role="menuitemradio"
					aria-checked={theme.mode === option.value}
					onclick={() => choose(option.value)}
				>
					{option.label}
					{#if theme.mode === option.value}
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg
						>
					{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.theme-toggle {
		position: relative;
	}

	.btn svg {
		width: 1.125rem;
		height: 1.125rem;
	}
	.icon-moon {
		display: none;
	}
	:global(.dark) .icon-sun {
		display: none;
	}
	:global(.dark) .icon-moon {
		display: block;
	}

	/* shadcn DropdownMenu content. */
	.menu {
		position: absolute;
		top: calc(100% + 0.25rem);
		right: 0;
		z-index: 50;
		min-width: 8rem;
		padding: 0.25rem;
		background: var(--popover);
		color: var(--popover-foreground);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
		animation: pop 0.12s ease both;
	}

	.item {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.375rem 0.5rem;
		border-radius: var(--radius-sm);
		font-size: 0.875rem;
		text-align: left;
	}
	.item:hover,
	.item:focus-visible {
		background: var(--accent);
		color: var(--accent-foreground);
		box-shadow: none;
	}
	.item svg {
		width: 1rem;
		height: 1rem;
	}

	@keyframes pop {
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
		.menu {
			animation: none;
		}
	}
</style>
