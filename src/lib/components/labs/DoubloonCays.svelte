<script lang="ts">
	import { onMount } from 'svelte';
	import { startDoubloon } from '$lib/labs/doubloon/engine';

	let root = $state<HTMLDivElement | null>(null);

	// The engine owns the canvas and DOM updates; it returns its own cleanup.
	onMount(() => (root ? startDoubloon(root) : undefined));
</script>

<div class="dc" bind:this={root}>
	<div
		class="frame"
		data-el="frame"
		role="application"
		aria-label="Doubloon Cays game. WASD or arrow keys to sail, Q and E fire port and starboard cannons, F to go ashore or board, Space to dig."
		tabindex="-1"
	>
		<canvas data-el="game"></canvas>
		<div class="hud">
			<span class="badge badge-outline hud-badge">Chests <b data-el="found">0/5</b></span>
			<span class="badge badge-outline hud-badge">Doubloons <b data-el="gold">0</b></span>
			<span class="badge badge-outline hud-badge"><b data-el="time">0:00</b></span>
			<span class="badge badge-outline hud-badge hull">Hull <b data-el="hull">10/10</b></span>
			<span class="badge hud-badge" data-el="place">Open sea</span>
		</div>
		<canvas class="mini" data-el="mini" aria-hidden="true"></canvas>
		<div class="toast" data-el="toast" role="status"></div>
		<div class="keys" aria-hidden="true">
			<kbd><b>WASD</b> sail</kbd><kbd><b>Q</b> / <b>E</b> fire port / starboard</kbd><kbd
				><b>F</b> ashore</kbd
			><kbd><b>Space</b> dig</kbd>
		</div>
		<div class="acts">
			<button type="button" class="btn btn-outline" data-el="port">Port</button>
			<button type="button" class="btn btn-outline" data-el="star">Starboard</button>
			<button type="button" class="btn btn-outline" data-el="act" disabled>Go ashore</button>
			<button type="button" class="btn" data-el="dig" hidden>Dig</button>
		</div>
		<div class="ov" data-el="ov"></div>
	</div>

	<div class="below">
		<section class="card">
			<h2>Chart</h2>
			<form data-el="seedForm">
				<label for="dc-seed">Seed</label>
				<div class="row">
					<input id="dc-seed" data-el="seed" autocomplete="off" spellcheck="false" />
					<button class="btn btn-lg">Sail it</button>
				</div>
			</form>
			<div class="row">
				<button type="button" class="btn btn-outline" data-el="new">New chain</button>
				<button type="button" class="btn btn-outline" data-el="copy">Copy seed</button>
			</div>
			<p>
				The same seed always builds the same chain, so friends can race the same map. Add it to the
				URL as <code>#seed</code> to share a link. On touch screens, press and drag on the map to steer.
			</p>
		</section>
		<section class="card">
			<h2>Captain's log</h2>
			<ol class="log" data-el="log"></ol>
		</section>
		<section class="card wide">
			<h2>How it's built</h2>
			<ul class="built">
				<li>A seeded PRNG drives everything, so a short seed rebuilds the world exactly.</li>
				<li>
					Islands are value-noise fBm shaped around points on a Bézier arc, like the Antilles.
				</li>
				<li>
					A flood fill names each island; a BFS over open water guarantees every bottle and chest
					can be reached.
				</li>
				<li>
					Terrain is pre-rendered once to an offscreen canvas; palms, ship and pirate are
					depth-sorted each frame.
				</li>
				<li>
					Rival captains run a small state machine: patrol, chase, then circle to bring a broadside
					to bear. Cannonballs are simulated projectiles with real range.
				</li>
				<li>The loop sleeps when the game is off screen or the tab is hidden. No libraries.</li>
			</ul>
		</section>
	</div>
</div>

<style>
	.dc :global([hidden]) {
		display: none !important;
	}

	.frame {
		position: relative;
		height: min(72vh, 700px);
		min-height: 400px;
		border-radius: var(--radius-xl);
		overflow: hidden;
		background: #14506b;
		border: 1px solid var(--border);
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.frame:focus {
		outline: none;
	}
	canvas[data-el='game'] {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}

	.hud {
		position: absolute;
		left: 0.75rem;
		top: 0.75rem;
		display: flex;
		gap: 0.375rem;
		flex-wrap: wrap;
		max-width: calc(100% - 13rem);
		pointer-events: none;
	}
	.hud-badge {
		background: var(--card);
		font-size: 0.8125rem;
		padding: 0.25rem 0.625rem;
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.08);
	}
	.hud-badge b {
		font-family: var(--font-mono);
		font-weight: 500;
	}
	.hull:global(.low) {
		background: var(--brand);
		color: #fff;
		border-color: transparent;
	}
	[data-el='place'] {
		background: var(--primary);
		color: var(--primary-foreground);
	}

	.mini {
		position: absolute;
		right: 0.75rem;
		top: 0.75rem;
		width: 180px;
		height: 100px;
		background: var(--muted);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.08);
		pointer-events: none;
	}

	.toast {
		position: absolute;
		left: 50%;
		top: 3.5rem;
		transform: translate(-50%, -6px);
		width: min(420px, calc(100% - 1.5rem));
		background: var(--card);
		color: var(--card-foreground);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		padding: 0.75rem 0.875rem;
		font-size: 0.875rem;
		line-height: 1.45;
		box-shadow: 0 10px 24px -8px rgb(0 0 0 / 0.25);
		opacity: 0;
		transition:
			opacity 0.2s ease,
			transform 0.2s ease;
		pointer-events: none;
	}
	.toast:global(.on) {
		opacity: 1;
		transform: translate(-50%, 0);
	}

	.keys {
		position: absolute;
		left: 0.75rem;
		bottom: 0.75rem;
		display: flex;
		gap: 0.375rem;
		flex-wrap: wrap;
		pointer-events: none;
	}
	kbd {
		font: 500 0.75rem/1 var(--font-mono);
		background: var(--card);
		color: var(--muted-foreground);
		border: 1px solid var(--border);
		border-radius: calc(var(--radius) - 4px);
		padding: 0.3rem 0.45rem;
	}
	kbd b {
		color: var(--foreground);
		font-weight: 500;
	}

	.acts {
		position: absolute;
		right: 0.75rem;
		bottom: 0.75rem;
		display: flex;
		gap: 0.5rem;
	}
	.acts .btn {
		height: 2.5rem;
	}
	.acts .btn:disabled {
		opacity: 0.5;
		pointer-events: none;
	}

	/* Overlay content is injected by the engine, hence :global. */
	.ov {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 1rem;
		background: rgb(0 0 0 / 0.45);
		backdrop-filter: blur(2px);
	}
	.ov :global(.card) {
		max-width: 440px;
		gap: 0.75rem;
		box-shadow: 0 20px 50px -12px rgb(0 0 0 / 0.4);
	}
	.ov :global(h2) {
		font-size: 1.25rem;
		line-height: 1.75rem;
		font-weight: 600;
		letter-spacing: -0.025em;
		text-wrap: balance;
	}
	.ov :global(p) {
		font-size: 0.875rem;
		line-height: 1.5rem;
		color: var(--muted-foreground);
	}
	.ov :global(.row) {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.25rem;
	}
	.ov :global(small) {
		font: 500 0.75rem var(--font-mono);
		color: var(--muted-foreground);
	}
	.ov :global(.stats) {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
	}
	.ov :global(.stats div) {
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		padding: 0.625rem 0.75rem;
	}
	.ov :global(.stats b) {
		display: block;
		font-size: 1.5rem;
		line-height: 1.1;
		font-weight: 600;
		letter-spacing: -0.025em;
	}
	.ov :global(.stats span) {
		font-size: 0.75rem;
		color: var(--muted-foreground);
	}

	.below {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr) minmax(0, 1fr);
		gap: 1.5rem;
		margin-top: 1.5rem;
	}
	.below .card {
		gap: 1rem;
	}
	.below h2 {
		font-size: 1.125rem;
		line-height: 1.75rem;
		font-weight: 600;
		letter-spacing: -0.025em;
	}
	.below p,
	.built li {
		font-size: 0.875rem;
		line-height: 1.5rem;
		color: var(--muted-foreground);
	}
	label {
		display: block;
		font-size: 0.875rem;
		font-weight: 500;
		margin-bottom: 0.375rem;
	}
	.row {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	input {
		flex: 1 1 140px;
		height: 2.5rem;
		padding: 0 0.75rem;
		font: inherit;
		font-size: 1rem;
		color: var(--foreground);
		background: transparent;
		border: 1px solid var(--input);
		border-radius: var(--radius-md);
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
	}
	code {
		font-family: var(--font-mono);
		font-size: 0.8125rem;
	}
	.built {
		list-style: disc;
		padding-left: 1.125rem;
		display: grid;
		gap: 0.375rem;
	}

	.log {
		display: grid;
	}
	.log :global(li) {
		display: grid;
		grid-template-columns: 1.75rem minmax(0, 1fr);
		gap: 0.125rem 0.75rem;
		padding: 0.625rem 0;
		border-top: 1px solid var(--border);
	}
	.log :global(li:first-child) {
		border-top: 0;
		padding-top: 0;
	}
	.log :global(li::before) {
		content: attr(data-n);
		grid-row: span 2;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 999px;
		display: grid;
		place-items: center;
		font: 500 0.75rem var(--font-mono);
		border: 1px dashed var(--border);
		color: var(--muted-foreground);
	}
	.log :global(li.clue::before) {
		border-color: var(--brand);
		color: var(--brand);
	}
	.log :global(li.done::before) {
		content: '✓';
		background: var(--brand);
		border: 1px solid var(--brand);
		color: #fff;
	}
	.log :global(b) {
		font-size: 0.875rem;
		font-weight: 500;
	}
	.log :global(span) {
		font-size: 0.8125rem;
		color: var(--muted-foreground);
	}

	@media (max-width: 980px) {
		.below {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.wide {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 640px) {
		.below {
			grid-template-columns: minmax(0, 1fr);
		}
		.frame {
			height: 68vh;
			min-height: 380px;
		}
		.mini {
			width: 132px;
			height: 74px;
		}
		.hud {
			max-width: calc(100% - 10rem);
		}
		.keys {
			display: none;
		}
		.toast {
			top: auto;
			bottom: 4.25rem;
		}
	}
</style>
