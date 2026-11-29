<script lang="ts">
	import { onMount } from 'svelte';
	import ChordDiagram from './ChordDiagram.svelte';
	import {
		ORDINALS,
		PRESETS,
		QUALITIES,
		QUALITY_GROUPS,
		SHARPS,
		chordTones,
		generateVoicings,
		noteName,
		octaveOf,
		tabOf,
		type Accidental,
		type Voicing
	} from '$lib/labs/chords/engine';
	import { strum } from '$lib/labs/chords/audio';

	const STORE = 'gilby:chord-lab';
	const MIN_STRINGS = 3;
	const MAX_STRINGS = 10;

	let tuning = $state(PRESETS[0].tuning.slice());
	let root = $state(0);
	let quality = $state('maj');
	let inversion = $state(0);
	let span = $state(4);
	let dots = $state<'int' | 'note'>('int');
	let acc = $state<Accidental>('s');
	let sel = $state(0);
	let copied = $state<string | null>(null);
	let loaded = false;

	const nm = (pc: number) => noteName(pc, acc);
	const tones = $derived(chordTones(root, quality));
	const intervalOf = $derived(Object.fromEntries(tones.map((t) => [t.pc, t.label])));
	const voicings = $derived(
		generateVoicings({
			tuning,
			root,
			quality,
			inversion: inversion < tones.length ? inversion : 0,
			span
		})
	);
	const current = $derived<Voicing | undefined>(voicings[sel] ?? voicings[0]);
	const preset = $derived(
		PRESETS.find(
			(p) => p.tuning.length === tuning.length && p.tuning.every((m, i) => m === tuning[i])
		)
	);
	const baseName = $derived(nm(root) + QUALITIES[quality].suffix);
	const nameOf = (v?: Voicing) => (v && v.bass !== root ? `${baseName}/${nm(v.bass)}` : baseName);

	const invText = $derived(
		inversion < 0
			? 'Any bass note'
			: inversion === 0 || inversion >= tones.length
				? 'Root position'
				: `${ORDINALS[inversion]} inversion · ${nm(tones[inversion].pc)} in the bass`
	);
	const sounding = $derived(
		current
			? current.frets
					.map((f, i) => (f < 0 ? null : tuning[i] + f))
					.filter((m): m is number => m !== null)
					.sort((a, b) => a - b)
			: []
	);
	const position = $derived.by(() => {
		const fr = current?.frets.filter((f) => f > 0) ?? [];
		if (!fr.length) return 'Open strings only';
		const lo = Math.min(...fr);
		const hi = Math.max(...fr);
		return lo === hi ? `Fret ${lo}` : `Frets ${lo}–${hi}`;
	});

	// Any change to the chord or instrument starts back at the best voicing.
	const pick = (fn: () => void) => {
		fn();
		sel = 0;
	};
	const setString = (i: number, midi: number) =>
		pick(() => (tuning[i] = Math.max(12, Math.min(108, midi))));
	const step = (d: number) => {
		if (voicings.length) sel = (sel + d + voicings.length) % voicings.length;
	};

	async function copyTab() {
		if (!current) return;
		const text = `${nameOf(current)}: ${tabOf(current)}`;
		try {
			await navigator.clipboard.writeText(text);
			copied = `Copied ${text}`;
		} catch {
			copied = text;
		}
		setTimeout(() => (copied = null), 1800);
	}

	function onKey(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable) return;
		if (e.key === 'ArrowLeft') step(-1);
		else if (e.key === 'ArrowRight') step(1);
	}

	onMount(() => {
		try {
			const s = JSON.parse(localStorage.getItem(STORE) ?? 'null');
			if (
				s &&
				Array.isArray(s.tuning) &&
				s.tuning.length >= MIN_STRINGS &&
				s.tuning.length <= MAX_STRINGS
			) {
				tuning = s.tuning;
				if (QUALITIES[s.quality]) quality = s.quality;
				root = s.root ?? root;
				inversion = s.inversion ?? inversion;
				span = s.span ?? span;
				dots = s.dots ?? dots;
				acc = s.acc ?? acc;
			}
		} catch {
			// Storage blocked; start from defaults.
		}
		loaded = true;
	});

	$effect(() => {
		const s = { tuning: $state.snapshot(tuning), root, quality, inversion, span, dots, acc };
		if (!loaded) return;
		try {
			localStorage.setItem(STORE, JSON.stringify(s));
		} catch {
			// Ignore.
		}
	});
</script>

<svelte:window onkeydown={onKey} />

<div class="cl">
	<section class="card stage" aria-live="polite">
		<div class="namebar">
			<div>
				<div class="cname">{nameOf(current)}</div>
				<p class="sub">
					<b>{QUALITIES[quality].name}</b> · {tones.map((t) => nm(t.pc)).join(' ')} · {invText}
				</p>
			</div>
			<div class="acts">
				<button
					type="button"
					class="btn btn-outline btn-icon"
					aria-label="Previous voicing"
					disabled={voicings.length < 2}
					onclick={() => step(-1)}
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
				<span class="count">{voicings.length ? sel + 1 : 0} / {voicings.length}</span>
				<button
					type="button"
					class="btn btn-outline btn-icon"
					aria-label="Next voicing"
					disabled={voicings.length < 2}
					onclick={() => step(1)}
				>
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
				<button type="button" class="btn" disabled={!current} onclick={() => strum(sounding)}>
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
						><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path
							d="M19 5a10 10 0 0 1 0 14"
						/></svg
					>
					Strum
				</button>
			</div>
		</div>

		<div class="big" style:--bw="{Math.min(560, 140 + tuning.length * 42)}px">
			{#if current}
				<ChordDiagram
					big
					voicing={current}
					{tuning}
					{root}
					dotLabel={(pc) => (dots === 'int' ? intervalOf[pc] : nm(pc))}
					stringLabel={(m) => nm(m)}
					label="{nameOf(current)} chord diagram, {tabOf(current)}"
				/>
			{:else}
				<p class="empty">
					No playable voicing fits this tuning within a {span}-fret span. Try a wider span, “Any”
					bass, or adding strings.
				</p>
			{/if}
		</div>

		{#if current}
			<div class="tabline">
				<span>Tab <b>{tabOf(current)}</b></span>
				<span>{position}</span>
				<span>Low to high <b>{sounding.map((m) => nm(m) + octaveOf(m)).join(' ')}</b></span>
			</div>
		{/if}
	</section>

	<aside class="card panel">
		<div class="grp">
			<div class="ch">
				<h2>Chord</h2>
				<span class="desc">Root, quality, inversion</span>
			</div>
			<div class="roots">
				{#each SHARPS, pc}
					<button
						type="button"
						class="chip"
						aria-pressed={pc === root}
						onclick={() => pick(() => (root = pc))}
					>
						{nm(pc)}
					</button>
				{/each}
			</div>
			<select
				aria-label="Chord quality"
				value={quality}
				onchange={(e) => pick(() => (quality = e.currentTarget.value))}
			>
				{#each QUALITY_GROUPS as [group, keys] (group)}
					<optgroup label={group}>
						{#each keys as k (k)}
							<option value={k}>{QUALITIES[k].name}</option>
						{/each}
					</optgroup>
				{/each}
			</select>
			<div class="invs" role="group" aria-label="Inversion">
				<button
					type="button"
					class="chip"
					aria-pressed={inversion < 0}
					onclick={() => pick(() => (inversion = -1))}
				>
					Any<small>bass</small>
				</button>
				{#each tones as t, i (i)}
					<button
						type="button"
						class="chip"
						aria-pressed={inversion === i || (i === 0 && inversion >= tones.length)}
						onclick={() => pick(() => (inversion = i))}
					>
						{ORDINALS[i]}<small>{nm(t.pc)} in bass</small>
					</button>
				{/each}
			</div>
		</div>

		<div class="sep"></div>

		<div class="grp">
			<div class="ch">
				<h2>Instrument</h2>
				<span class="desc">Listed left to right as charted</span>
			</div>
			<select
				aria-label="Instrument preset"
				value={preset?.id ?? 'custom'}
				onchange={(e) => {
					const p = PRESETS.find((x) => x.id === e.currentTarget.value);
					if (p) pick(() => (tuning = p.tuning.slice()));
				}}
			>
				{#each PRESETS as p (p.id)}
					<option value={p.id}>{p.name}</option>
				{/each}
				<option value="custom" disabled>Custom tuning</option>
			</select>
			<div class="row2">
				<span class="lbl">Strings</span>
				<div class="stepper">
					<button
						type="button"
						class="btn btn-outline btn-icon"
						aria-label="Remove highest string"
						disabled={tuning.length <= MIN_STRINGS}
						onclick={() => pick(() => tuning.pop())}>&minus;</button
					>
					<span>{tuning.length} strings</span>
					<button
						type="button"
						class="btn btn-outline btn-icon"
						aria-label="Add a string"
						disabled={tuning.length >= MAX_STRINGS}
						onclick={() => pick(() => tuning.push(Math.min(108, tuning[tuning.length - 1] + 5)))}
						>+</button
					>
				</div>
			</div>
			<div class="strings">
				{#each tuning as m, i (i)}
					{@const num = tuning.length - i}
					<div class="srow">
						<label for="cl-n{i}">Str {num}</label>
						<select
							id="cl-n{i}"
							aria-label="String {num} note"
							value={m % 12}
							onchange={(e) => setString(i, (octaveOf(m) + 1) * 12 + +e.currentTarget.value)}
						>
							{#each SHARPS, pc}
								<option value={pc}>{nm(pc)}</option>
							{/each}
						</select>
						<select
							aria-label="String {num} octave"
							value={octaveOf(m)}
							onchange={(e) => setString(i, (+e.currentTarget.value + 1) * 12 + (m % 12))}
						>
							{#each [0, 1, 2, 3, 4, 5, 6, 7] as o (o)}
								<option value={o}>{o}</option>
							{/each}
						</select>
						<button
							type="button"
							class="btn btn-outline btn-icon"
							aria-label="Tune string {num} down a semitone"
							onclick={() => setString(i, m - 1)}>&minus;</button
						>
						<button
							type="button"
							class="btn btn-outline btn-icon"
							aria-label="Tune string {num} up a semitone"
							onclick={() => setString(i, m + 1)}>+</button
						>
					</div>
				{/each}
			</div>
		</div>

		<div class="sep"></div>

		<div class="grp">
			<div class="ch"><h2>Display</h2></div>
			<div class="opts">
				<div class="seg" role="group" aria-label="Dot labels">
					<button type="button" aria-pressed={dots === 'int'} onclick={() => (dots = 'int')}
						>Intervals</button
					>
					<button type="button" aria-pressed={dots === 'note'} onclick={() => (dots = 'note')}
						>Notes</button
					>
				</div>
				<div class="seg" role="group" aria-label="Accidentals">
					<button
						type="button"
						aria-label="Sharps"
						aria-pressed={acc === 's'}
						onclick={() => (acc = 's')}>♯</button
					>
					<button
						type="button"
						aria-label="Flats"
						aria-pressed={acc === 'f'}
						onclick={() => (acc = 'f')}>♭</button
					>
				</div>
			</div>
			<div class="row2">
				<label class="lbl" for="cl-span">Max fret span</label>
				<select
					id="cl-span"
					class="span"
					value={span}
					onchange={(e) => pick(() => (span = +e.currentTarget.value))}
				>
					<option value={3}>3 frets</option>
					<option value={4}>4 frets</option>
					<option value={5}>5 frets</option>
				</select>
			</div>
			<button type="button" class="btn btn-outline full" disabled={!current} onclick={copyTab}>
				{copied ?? 'Copy chord as tab'}
			</button>
		</div>
	</aside>

	<section class="alts">
		<div class="ch">
			<h2>All voicings</h2>
			<span class="legend"><span><i class="r"></i>Root</span><span><i></i>Chord tone</span></span>
		</div>
		{#if voicings.length}
			<div class="grid">
				{#each voicings as v, i (tabOf(v))}
					<button type="button" class="alt" aria-pressed={i === sel} onclick={() => (sel = i)}>
						<ChordDiagram voicing={v} {tuning} {root} label="{nameOf(v)}, {tabOf(v)}" />
						<span>{tabOf(v)}</span>
						<em>{v.bass !== root ? nameOf(v) : ''}</em>
					</button>
				{/each}
			</div>
		{:else}
			<p class="empty left">Nothing to show yet.</p>
		{/if}
		<p class="note">
			How it works: every fret within your span is tried on every string, from the open position up
			to fret 15. Shapes that need more than four fingers (counting one barre) are thrown out, and
			the rest are ranked by muted strings, reach and position. The bass note is the lowest-sounding
			pitch, so on re-entrant tunings a shape like ukulele G7 (0212) counts as an inversion; pick
			“Any” bass to see every shape. The banjo's short fifth string is treated as a full-length
			string.
		</p>
	</section>
</div>

<style>
	.cl {
		display: grid;
		gap: 1.5rem;
		grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr);
		grid-template-areas: 'stage panel' 'alts panel';
		align-items: start;
	}
	.stage {
		grid-area: stage;
		gap: 0;
	}
	.panel {
		grid-area: panel;
	}
	.alts {
		grid-area: alts;
	}
	.namebar {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
		align-items: flex-end;
		justify-content: space-between;
	}
	.cname {
		font-size: 2.25rem;
		line-height: 1;
		font-weight: 700;
		letter-spacing: -0.025em;
	}
	.sub {
		color: var(--muted-foreground);
		font-size: 0.875rem;
		margin-top: 0.5rem;
	}
	.sub b {
		font-weight: 500;
		color: var(--foreground);
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.count {
		font:
			500 0.8125rem 'Geist Mono',
			ui-monospace,
			monospace;
		color: var(--muted-foreground);
		padding: 0 0.25rem;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.big {
		display: grid;
		place-items: center;
		padding: 1.25rem 0 0.5rem;
		min-height: 300px;
	}
	.big > :global(svg) {
		max-width: min(100%, var(--bw, 420px));
	}
	.empty {
		color: var(--muted-foreground);
		text-align: center;
		max-width: 38ch;
		font-size: 0.875rem;
	}
	.empty.left {
		text-align: left;
	}
	.tabline {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: center;
		border-top: 1px solid var(--border);
		padding-top: 1rem;
		margin-top: 0.5rem;
	}
	.tabline span {
		font:
			400 0.8125rem 'Geist Mono',
			ui-monospace,
			monospace;
		color: var(--muted-foreground);
		background: var(--muted);
		border-radius: var(--radius-md);
		padding: 0.25rem 0.5rem;
	}
	.tabline b {
		color: var(--foreground);
		font-weight: 500;
	}
	.ch {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	h2 {
		font-size: 1rem;
		line-height: 1.25;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.desc {
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}
	.lbl {
		font-size: 0.875rem;
		font-weight: 500;
	}
	.grp {
		display: grid;
		gap: 0.75rem;
	}
	.sep {
		height: 1px;
		background: var(--border);
		margin: 0 -1.5rem;
	}
	.roots {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 0.375rem;
	}
	.chip {
		height: 2.25rem;
		border-radius: var(--radius-md);
		border: 1px solid var(--border);
		background: var(--background);
		font-weight: 500;
		font-size: 0.875rem;
		padding: 0 0.5rem;
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
		transition: background-color 0.15s ease;
	}
	.chip:hover {
		background: var(--accent);
	}
	.chip[aria-pressed='true'] {
		background: var(--primary);
		color: var(--primary-foreground);
		border-color: var(--primary);
	}
	.invs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	.invs .chip {
		height: auto;
		min-height: 2.75rem;
		padding: 0.25rem 0.75rem;
		display: inline-flex;
		flex-direction: column;
		justify-content: center;
		line-height: 1.15;
	}
	.invs small {
		font-size: 0.6875rem;
		font-weight: 400;
		opacity: 0.7;
	}
	select {
		appearance: none;
		height: 2.25rem;
		width: 100%;
		border-radius: var(--radius-md);
		border: 1px solid var(--input);
		background: transparent
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
			no-repeat right 0.6rem center;
		padding: 0 2rem 0 0.75rem;
		font: inherit;
		font-size: 0.875rem;
		color: inherit;
		cursor: pointer;
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
	}
	select option,
	select optgroup {
		background: var(--card);
		color: var(--foreground);
	}
	select.span {
		width: 7.5em;
	}
	.row2 {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.5rem;
		align-items: center;
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	.stepper span {
		font:
			500 0.8125rem 'Geist Mono',
			ui-monospace,
			monospace;
		min-width: 6.5em;
		text-align: center;
	}
	.strings {
		display: grid;
		gap: 0.375rem;
	}
	.srow {
		display: grid;
		grid-template-columns: 3.2em minmax(0, 1fr) 4.4em 2.25rem 2.25rem;
		gap: 0.375rem;
		align-items: center;
	}
	.srow label {
		font:
			400 0.75rem 'Geist Mono',
			ui-monospace,
			monospace;
		color: var(--muted-foreground);
	}
	.seg {
		display: inline-flex;
		background: var(--muted);
		border-radius: var(--radius-md);
		padding: 3px;
	}
	.seg button {
		height: 1.875rem;
		border-radius: calc(var(--radius) - 4px);
		padding: 0 0.75rem;
		font-weight: 500;
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}
	.seg button[aria-pressed='true'] {
		background: var(--background);
		color: var(--foreground);
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.08);
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		align-items: center;
	}
	.full {
		width: 100%;
	}
	.btn:disabled {
		opacity: 0.5;
		pointer-events: none;
	}
	.alts .ch {
		margin: 0.25rem 0 0.75rem;
	}
	.legend {
		display: flex;
		gap: 1rem;
		font-size: 0.75rem;
		color: var(--muted-foreground);
		align-items: center;
	}
	.legend i {
		display: inline-block;
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		margin-right: 0.35rem;
		background: var(--foreground);
	}
	.legend i.r {
		background: var(--brand);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
		gap: 0.625rem;
	}
	.alt {
		background: var(--card);
		border: 1px solid var(--border);
		border-radius: var(--radius-xl);
		padding: 0.625rem 0.5rem 0.5rem;
		display: grid;
		gap: 0.25rem;
		justify-items: center;
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}
	.alt:hover {
		background: var(--accent);
	}
	.alt[aria-pressed='true'] {
		border-color: var(--foreground);
		box-shadow: 0 0 0 1px var(--foreground);
	}
	.alt > :global(svg) {
		max-width: 92px;
	}
	.alt span {
		font:
			400 0.75rem 'Geist Mono',
			ui-monospace,
			monospace;
		color: var(--muted-foreground);
	}
	.alt em {
		font-size: 0.75rem;
		font-weight: 500;
		font-style: normal;
		color: var(--brand);
		min-height: 1em;
	}
	.note {
		font-size: 0.8125rem;
		color: var(--muted-foreground);
		margin-top: 1rem;
		max-width: 72ch;
	}

	@media (min-width: 768px) {
		.cname {
			font-size: 3rem;
		}
	}
	@media (pointer: coarse) {
		.chip,
		select,
		.cl :global(.btn) {
			height: 2.75rem;
		}
		.cl :global(.btn-icon) {
			width: 2.75rem;
		}
		.srow {
			grid-template-columns: 2.8em minmax(0, 1fr) 4.2em 2.75rem 2.75rem;
		}
		.seg button {
			height: 2.375rem;
		}
	}
	@media (max-width: 960px) {
		.cl {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'stage' 'panel' 'alts';
		}
	}
	@media (max-width: 420px) {
		.roots {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
</style>
