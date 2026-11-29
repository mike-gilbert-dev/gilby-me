/**
 * Chord Lab engine: works out playable chord voicings for any fretted
 * instrument in any tuning. Pure functions, no DOM, so it can be tested or
 * reused on its own.
 *
 * Pitches are MIDI note numbers (E2 = 40). Tunings are listed in chart order,
 * left to right, which is not always low to high pitch (ukulele GCEA is
 * re-entrant), so "bass note" always means the lowest-sounding pitch.
 */

export const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export type Accidental = 's' | 'f';

export const noteName = (pc: number, acc: Accidental = 's') =>
	(acc === 'f' ? FLATS : SHARPS)[((pc % 12) + 12) % 12];

export const octaveOf = (midi: number) => Math.floor(midi / 12) - 1;

export const ORDINALS = ['Root', '1st', '2nd', '3rd', '4th', '5th'];

export type Preset = { id: string; name: string; tuning: number[] };

export const PRESETS: Preset[] = [
	{ id: 'guitar', name: 'Guitar · Standard', tuning: [40, 45, 50, 55, 59, 64] },
	{ id: 'dropd', name: 'Guitar · Drop D', tuning: [38, 45, 50, 55, 59, 64] },
	{ id: 'dadgad', name: 'Guitar · DADGAD', tuning: [38, 45, 50, 55, 57, 62] },
	{ id: 'openg', name: 'Guitar · Open G', tuning: [38, 43, 50, 55, 59, 62] },
	{ id: 'g7', name: '7-string guitar', tuning: [35, 40, 45, 50, 55, 59, 64] },
	{ id: 'bass', name: 'Bass · 4-string', tuning: [28, 33, 38, 43] },
	{ id: 'bass5', name: 'Bass · 5-string', tuning: [23, 28, 33, 38, 43] },
	{ id: 'uke', name: 'Ukulele · GCEA', tuning: [67, 60, 64, 69] },
	{ id: 'bari', name: 'Baritone ukulele · DGBE', tuning: [50, 55, 59, 64] },
	{ id: 'mando', name: 'Mandolin · GDAE', tuning: [55, 62, 69, 76] },
	{ id: 'banjo', name: 'Banjo · Open G', tuning: [67, 50, 55, 59, 62] },
	{ id: 'tenor', name: 'Tenor banjo · CGDA', tuning: [48, 55, 62, 69] }
];

/** [semitones above root, interval label, optional?] */
type ToneDef = [number, string, boolean?];
export type Quality = { name: string; suffix: string; tones: ToneDef[] };

export const QUALITIES: Record<string, Quality> = {
	maj: {
		name: 'Major',
		suffix: '',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5']
		]
	},
	min: {
		name: 'Minor',
		suffix: 'm',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[7, '5']
		]
	},
	dim: {
		name: 'Diminished',
		suffix: 'dim',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[6, '♭5']
		]
	},
	aug: {
		name: 'Augmented',
		suffix: 'aug',
		tones: [
			[0, 'R'],
			[4, '3'],
			[8, '♯5']
		]
	},
	sus2: {
		name: 'Suspended 2nd',
		suffix: 'sus2',
		tones: [
			[0, 'R'],
			[2, '2'],
			[7, '5']
		]
	},
	sus4: {
		name: 'Suspended 4th',
		suffix: 'sus4',
		tones: [
			[0, 'R'],
			[5, '4'],
			[7, '5']
		]
	},
	p5: {
		name: 'Power chord',
		suffix: '5',
		tones: [
			[0, 'R'],
			[7, '5']
		]
	},
	M6: {
		name: 'Major 6th',
		suffix: '6',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[9, '6']
		]
	},
	m6: {
		name: 'Minor 6th',
		suffix: 'm6',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[7, '5', true],
			[9, '6']
		]
	},
	d7: {
		name: 'Dominant 7th',
		suffix: '7',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[10, '♭7']
		]
	},
	M7: {
		name: 'Major 7th',
		suffix: 'maj7',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[11, '7']
		]
	},
	m7: {
		name: 'Minor 7th',
		suffix: 'm7',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[7, '5', true],
			[10, '♭7']
		]
	},
	mM7: {
		name: 'Minor-major 7th',
		suffix: 'm(maj7)',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[7, '5', true],
			[11, '7']
		]
	},
	dim7: {
		name: 'Diminished 7th',
		suffix: 'dim7',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[6, '♭5'],
			[9, '°7']
		]
	},
	hd7: {
		name: 'Half-diminished',
		suffix: 'm7♭5',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[6, '♭5'],
			[10, '♭7']
		]
	},
	s47: {
		name: '7sus4',
		suffix: '7sus4',
		tones: [
			[0, 'R'],
			[5, '4'],
			[7, '5', true],
			[10, '♭7']
		]
	},
	add9: {
		name: 'Add 9',
		suffix: 'add9',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5'],
			[2, '9']
		]
	},
	madd9: {
		name: 'Minor add 9',
		suffix: 'm(add9)',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[7, '5'],
			[2, '9']
		]
	},
	d9: {
		name: 'Dominant 9th',
		suffix: '9',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[10, '♭7'],
			[2, '9']
		]
	},
	M9: {
		name: 'Major 9th',
		suffix: 'maj9',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[11, '7'],
			[2, '9']
		]
	},
	m9: {
		name: 'Minor 9th',
		suffix: 'm9',
		tones: [
			[0, 'R'],
			[3, '♭3'],
			[7, '5', true],
			[10, '♭7'],
			[2, '9']
		]
	},
	s9: {
		name: '7♯9',
		suffix: '7♯9',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[10, '♭7'],
			[3, '♯9']
		]
	},
	d13: {
		name: 'Dominant 13th',
		suffix: '13',
		tones: [
			[0, 'R'],
			[4, '3'],
			[7, '5', true],
			[10, '♭7'],
			[2, '9', true],
			[9, '13']
		]
	}
};

export const QUALITY_GROUPS: [string, string[]][] = [
	['Triads', ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4', 'p5']],
	['Sixths & sevenths', ['M6', 'm6', 'd7', 'M7', 'm7', 'mM7', 'dim7', 'hd7', 's47']],
	['Extended', ['add9', 'madd9', 'd9', 'M9', 'm9', 's9', 'd13']]
];

export type Tone = { pc: number; label: string; optional: boolean };

export const chordTones = (root: number, quality: string): Tone[] =>
	QUALITIES[quality].tones.map(([s, label, opt]) => ({
		pc: (root + s) % 12,
		label,
		optional: !!opt
	}));

export type Voicing = {
	/** Fret per string, chart order. -1 = muted, 0 = open. */
	frets: number[];
	/** Pitch class of the lowest-sounding note. */
	bass: number;
	/** [first string, last string, fret] when the shape needs a barre. */
	barre: [number, number, number] | null;
	score: number;
};

export type GenerateOptions = {
	tuning: number[];
	root: number;
	quality: string;
	/** Index into the chord's tones for the bass note, or -1 for any. */
	inversion: number;
	/** Widest fret stretch allowed (open strings don't count). */
	span: number;
	maxFret?: number;
	limit?: number;
};

/**
 * Tries every fret inside each `span`-wide window up the neck (plus open and
 * muted strings), keeps shapes that contain every required chord tone, have
 * the right bass note and need at most four fingers (a barre counts as one),
 * then ranks them by muted strings, reach and position.
 */
export function generateVoicings(o: GenerateOptions): Voicing[] {
	const { tuning: T, root, quality, inversion, span, maxFret = 15, limit = 36 } = o;
	const n = T.length;
	const tones = chordTones(root, quality);
	const inv = inversion < tones.length ? inversion : 0;
	const bass = inv >= 0 ? tones[inv].pc : null;
	const req = tones.filter((t, i) => !t.optional || i === inv).map((t) => t.pc);
	if (req.length > n) return [];

	const inChord = new Set(tones.map((t) => t.pc));
	let reqMask = 0;
	for (const p of req) reqMask |= 1 << p;
	let optMask = 0;
	for (const t of tones) if (t.optional) optMask |= 1 << t.pc;

	const minSounding = Math.min(n, Math.max(req.length, n <= 4 ? n - 1 : n <= 6 ? 4 : n - 3));
	const maxMuted = n - minSounding;
	const seen = new Map<string, Voicing>();
	const arr = new Array<number>(n);

	const evaluate = (mask: number, bpc: number) => {
		if ((mask & reqMask) !== reqMask) return;
		if (bass !== null && bpc !== bass) return;
		const key = arr.join(',');
		if (seen.has(key)) return;

		const fretted: number[] = [];
		for (let i = 0; i < n; i++) if (arr[i] > 0) fretted.push(i);
		let minF = 0;
		let maxF = 0;
		let fingers = fretted.length;
		let barre: Voicing['barre'] = null;
		if (fretted.length) {
			minF = 99;
			for (const i of fretted) {
				minF = Math.min(minF, arr[i]);
				maxF = Math.max(maxF, arr[i]);
			}
			if (fretted.length > 4) {
				// Needs a barre: every string between its ends must be held at or above it.
				const at = fretted.filter((i) => arr[i] === minF);
				let ok = at.length > 1;
				if (ok) for (let i = at[0]; i <= at[at.length - 1]; i++) if (arr[i] < minF) ok = false;
				if (!ok) return;
				fingers = 1 + fretted.filter((i) => arr[i] > minF).length;
				if (fingers > 4) return;
				barre = [at[0], at[at.length - 1], minF];
			}
		}

		const sounding: number[] = [];
		for (let i = 0; i < n; i++) if (arr[i] >= 0) sounding.push(i);
		const first = sounding[0];
		const last = sounding[sounding.length - 1];
		const lead = first;
		const trail = n - 1 - last;
		const inner = last - first + 1 - sounding.length;
		const opens = arr.filter((f) => f === 0).length;
		let missing = 0;
		for (let p = 0; p < 12; p++) if ((optMask >> p) & 1 && !((mask >> p) & 1)) missing++;
		const muteWeight = n <= 4 ? 2 : 1;
		const score =
			(lead * 1.5 + trail * 3 + inner * 7) * muteWeight +
			minF * 0.35 +
			(maxF - minF) * 0.9 +
			fingers * 0.4 +
			opens * (maxF >= 4 ? 0.8 : -0.25) +
			missing * 1.5;
		seen.set(key, { frets: arr.slice(), bass: bpc, barre, score });
	};

	for (let w = 1; w <= maxFret - span + 1; w++) {
		const opts = T.map((m) => {
			const o = [-1];
			if (inChord.has(m % 12)) o.push(0);
			for (let f = w; f < w + span; f++) if (inChord.has((m + f) % 12)) o.push(f);
			return o;
		});
		const dfs = (
			i: number,
			muted: number,
			above: number,
			mask: number,
			lo: number,
			bpc: number
		) => {
			if (i === n) {
				if (n - muted >= minSounding) evaluate(mask, bpc);
				return;
			}
			for (const f of opts[i]) {
				arr[i] = f;
				if (f < 0) {
					if (muted < maxMuted) dfs(i + 1, muted + 1, above, mask, lo, bpc);
					continue;
				}
				if (f > w && above >= 4) continue;
				const m = T[i] + f;
				const lower = m < lo;
				dfs(
					i + 1,
					muted,
					above + (f > w ? 1 : 0),
					mask | (1 << (m % 12)),
					lower ? m : lo,
					lower ? m % 12 : bpc
				);
			}
		};
		dfs(0, 0, 0, 0, Infinity, -1);
	}

	return [...seen.values()].sort((a, b) => a.score - b.score).slice(0, limit);
}

/** "x32010", or dash-separated when any fret is two digits. */
export const tabOf = (v: Voicing) => {
	const sep = v.frets.some((f) => f > 9) ? '-' : '';
	return v.frets.map((f) => (f < 0 ? 'x' : f)).join(sep);
};
