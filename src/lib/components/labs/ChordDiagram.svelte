<script lang="ts">
	import type { Voicing } from '$lib/labs/chords/engine';

	type Props = {
		voicing: Voicing;
		tuning: number[];
		root: number;
		/** Full-size chart with dot labels and string names. */
		big?: boolean;
		/** Text inside a dot for a pitch class (big charts only). */
		dotLabel?: (pc: number) => string;
		/** Name under each string (big charts only). */
		stringLabel?: (midi: number) => string;
		label?: string;
	};
	let { voicing, tuning, root, big = false, dotLabel, stringLabel, label }: Props = $props();

	const n = $derived(tuning.length);
	const g = $derived(
		big
			? { sx: 30, rh: 34, pl: 38, pt: 30, pr: 18, pb: 30, r: 12, mr: 6, nut: 6 }
			: { sx: 15, rh: 17, pl: 12, pt: 13, pr: 8, pb: 6, r: 5.5, mr: 3, nut: 3.5 }
	);
	const fretted = $derived(voicing.frets.filter((f) => f > 0));
	const maxF = $derived(fretted.length ? Math.max(...fretted) : 0);
	const minF = $derived(fretted.length ? Math.min(...fretted) : 0);
	const start = $derived(maxF <= 5 ? 1 : minF);
	const rows = $derived(Math.max(big ? 5 : 4, maxF - start + 1));
	const W = $derived(g.pl + (n - 1) * g.sx + g.pr);
	const H = $derived(g.pt + rows * g.rh + g.pb);
	const X = (i: number) => g.pl + i * g.sx;
	const Y = (f: number) => g.pt + (f - start + 0.5) * g.rh;
	const my = $derived(g.pt - (big ? 14 : 7));
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label={label}>
	{#each { length: rows + 1 }, r}
		{@const nut = r === 0 && start === 1}
		<line
			class={nut ? 'nut' : 'fret'}
			x1={X(0) - (nut ? 1 : 0)}
			x2={X(n - 1) + (nut ? 1 : 0)}
			y1={g.pt + r * g.rh}
			y2={g.pt + r * g.rh}
			stroke-width={nut ? g.nut : undefined}
		/>
	{/each}
	{#each tuning, i}
		<line
			class="str"
			x1={X(i)}
			x2={X(i)}
			y1={g.pt}
			y2={g.pt + rows * g.rh}
			stroke-width={big ? 1 + ((n - 1 - i) / (n - 1)) * 1.3 : 1}
		/>
	{/each}

	{#if start > 1}
		<text class="pos" class:small={!big} x={g.pl - (big ? 12 : 5)} y={Y(start) + 4}
			>{start}{big ? 'fr' : ''}</text
		>
	{/if}

	{#each voicing.frets as f, i (i)}
		{#if f < 0}
			<path
				class="mk"
				d="M{X(i) - g.mr} {my - g.mr}L{X(i) + g.mr} {my + g.mr}M{X(i) + g.mr} {my - g.mr}L{X(i) -
					g.mr} {my + g.mr}"
			/>
		{:else if f === 0}
			<circle class="mk" cx={X(i)} cy={my} r={g.mr} />
		{/if}
	{/each}

	{#if voicing.barre}
		{@const [a, b, f] = voicing.barre}
		<rect
			class="barre"
			x={X(a) - g.r}
			y={Y(f) - g.r}
			width={X(b) - X(a) + 2 * g.r}
			height={2 * g.r}
			rx={g.r}
		/>
	{/if}

	{#each voicing.frets as f, i (i)}
		{#if f > 0}
			{@const pc = (tuning[i] + f) % 12}
			<circle class="dot" class:root={pc === root} cx={X(i)} cy={Y(f)} r={g.r} />
			{#if big && dotLabel}
				<text class="dtxt" class:root={pc === root} x={X(i)} y={Y(f)}>{dotLabel(pc)}</text>
			{/if}
		{/if}
	{/each}

	{#if big && stringLabel}
		{#each tuning as m, i (i)}
			<text class="slbl" x={X(i)} y={g.pt + rows * g.rh + 22}>{stringLabel(m)}</text>
		{/each}
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.str {
		stroke: var(--muted-foreground);
	}
	.fret {
		stroke: var(--border);
		stroke-width: 1.4;
	}
	.nut {
		stroke: var(--foreground);
	}
	.dot {
		fill: var(--foreground);
	}
	.dot.root {
		fill: var(--brand);
	}
	.dtxt {
		fill: var(--background);
		font:
			600 11px 'Geist',
			ui-sans-serif,
			sans-serif;
		text-anchor: middle;
		dominant-baseline: central;
	}
	.dtxt.root {
		fill: #fff;
	}
	.barre {
		fill: var(--foreground);
		opacity: 0.75;
	}
	.mk {
		stroke: var(--muted-foreground);
		fill: none;
		stroke-width: 1.6;
	}
	.slbl,
	.pos {
		fill: var(--muted-foreground);
		font:
			500 12px 'Geist Mono',
			ui-monospace,
			monospace;
	}
	.slbl {
		text-anchor: middle;
	}
	.pos {
		text-anchor: end;
	}
	.pos.small {
		font-size: 9px;
	}
</style>
