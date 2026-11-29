/**
 * Doubloon Cays — a tiny isometric treasure hunt (LAB/001).
 *
 * Plain Canvas 2D, no dependencies. `startDoubloon(root)` wires the game to
 * the markup rendered by DoubloonCays.svelte and returns a cleanup function
 * that cancels the render loop and removes every listener it added.
 *
 * Performance notes:
 * - Terrain is drawn once per seed to an offscreen canvas; each frame only
 *   blits it and redraws the handful of sprites in view.
 * - The loop stops entirely while the game is scrolled off screen or the tab
 *   is hidden, and restarts when it comes back.
 * - Device pixel ratio is capped at 2.
 */

const TW = 32,
	TH = 16,
	N = 96,
	EP = 3,
	OX = (N * TW) / 2,
	OY = 30;
const LEV = [0, 0, 1, 2, 3, 5, 7];
const D4: [number, number][] = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1]
];
const SEA = (t: number) => t <= 1;
const LAND = (t: number) => t >= 2 && t <= 6;
const WORDS = [
	'kraken',
	'parrot',
	'cutlass',
	'galleon',
	'corsair',
	'reef',
	'tide',
	'compass',
	'anchor',
	'lagoon',
	'squall',
	'marlin'
];
const NAMES = [
	'Cordero',
	'Vela',
	'Esperanza',
	'Calavera',
	'Tortuga',
	'Marea',
	'Coral',
	'Sombra',
	'Perla',
	'Ancla',
	'Sirena',
	'Brisa',
	'Loro',
	'Gaviota',
	'Caracol',
	'Mangle',
	'Ceniza',
	'Lucero',
	'Pelícano',
	'Sal'
];
const PRE = ['Isla', 'Cayo', 'Isla de', 'Punta', 'Bahía'];
const WHO = [
	'your old captain',
	'One-Eyed Inés',
	'Captain Marrow',
	'Black Tom Vásquez',
	'Old Salt Ada'
];
type RGB = [number, number, number];
const BASE: (RGB | null)[] = [
	null,
	null,
	[241, 220, 160],
	[140, 195, 90],
	[79, 154, 62],
	[150, 132, 96],
	[200, 190, 166]
];
const DEEP: RGB = [20, 80, 107],
	SHAL: RGB = [86, 200, 190];
const BRAND = '#de4222';
/** Combat tuning. Distances are in tiles, times in seconds. */
const HULL = 10,
	RELOAD = 1.5,
	RANGE = 6,
	BALL_SPEED = 8;

const cl = (v: number) => Math.max(0, Math.min(255, v | 0));
const rgb = (c: RGB, m = 1) => `rgb(${cl(c[0] * m)},${cl(c[1] * m)},${cl(c[2] * m)})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
	a[2] + (b[2] - a[2]) * t
];
const esc = (s: string) =>
	s.replace(
		/[&<>"']/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
	);
const proj = (x: number, y: number): [number, number] => [
	((x - y) * TW) / 2 + OX,
	((x + y) * TH) / 2 + OY
];

function hashStr(s: string) {
	let h = 2166136261;
	for (const c of s) {
		h ^= c.charCodeAt(0);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}
function rng(a: number) {
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
type Rand = () => number;
function shuf<T>(a: T[], r: Rand) {
	for (let i = a.length - 1; i > 0; i--) {
		const j = (r() * (i + 1)) | 0;
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
function noise(r: Rand) {
	const p = shuf([...Array(256).keys()], r),
		P = new Uint16Array(512),
		V = new Float32Array(256);
	for (let i = 0; i < 512; i++) P[i] = p[i & 255];
	for (let i = 0; i < 256; i++) V[i] = r();
	const f = (t: number) => t * t * (3 - 2 * t);
	return (x: number, y: number) => {
		const xi = Math.floor(x),
			yi = Math.floor(y),
			X = xi & 255,
			Y = yi & 255,
			u = f(x - xi),
			v = f(y - yi);
		const a = V[P[P[X] + Y]],
			b = V[P[P[X + 1] + Y]],
			c = V[P[P[X] + Y + 1]],
			d = V[P[P[X + 1] + Y + 1]];
		return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
	};
}

interface Ent {
	x: number;
	y: number;
	rad: number;
}
interface Ship extends Ent {
	vx: number;
	vy: number;
	a: number;
}
interface Pirate extends Ent {
	walk: number;
	face: number;
}
interface Treasure {
	x: number;
	y: number;
	name: string;
	v: number;
	who: string;
	cx: number;
	cy: number;
	cr: number;
	clue: boolean;
	found: boolean;
}
interface Bottle {
	x: number;
	y: number;
	i: number;
	got: boolean;
	ph: number;
}
interface Obj {
	x: number;
	y: number;
	k: 'palm' | 'rock';
	s: number;
	f: number;
}
/** w wake, s gold, r splash ring, p spray, f fire, k smoke, d debris */
interface Part {
	k: 'w' | 's' | 'r' | 'p' | 'f' | 'k' | 'd';
	x: number;
	y: number;
	l: number;
	vx: number;
	vy: number;
}
interface Foe extends Ship {
	hp: number;
	max: number;
	big: boolean;
	aggro: boolean;
	reload: number;
	tx: number;
	ty: number;
	stuck: number;
	avoid: number;
	avoidT: number;
	sink: number;
	dead: boolean;
	respawn: number;
}
interface Ball {
	x: number;
	y: number;
	vx: number;
	vy: number;
	t: number;
	life: number;
	foe: boolean;
}
interface World {
	T: Uint8Array;
	ID: Int16Array;
	islands: { id: number; tiles: number[]; name: string }[];
	ship: Ship;
	tre: Treasure[];
	bottles: Bottle[];
	obj: Obj[];
	glints: { x: number; y: number; p: number }[];
	terrain: HTMLCanvasElement;
	mcol: string[];
	foes: Foe[];
	water: number[];
	start: { x: number; y: number };
}
interface Game extends World {
	seed: string;
	mode: 'ship' | 'foot';
	me: Pirate | null;
	state: 'intro' | 'play' | 'won';
	time: number;
	gold: number;
	digs: number;
	dig: number;
	holes: { x: number; y: number; l: number }[];
	chests: { x: number; y: number }[];
	parts: Part[];
	texts: { x: number; y: number; s: string; l: number }[];
	fog: Uint8Array;
	miniT: number;
	placeT: number;
	wk: number;
	cam: { x: number; y: number };
	balls: Ball[];
	hull: number;
	reloadP: number;
	reloadS: number;
	sunk: number;
	shake: number;
	repairT: number;
}

function makeFoe(x: number, y: number, big: boolean, a: number): Foe {
	const max = big ? 5 : 3;
	return {
		x,
		y,
		rad: 0.4,
		vx: 0,
		vy: 0,
		a,
		hp: max,
		max,
		big,
		aggro: false,
		reload: 2,
		tx: x,
		ty: y,
		stuck: 0,
		avoid: 0,
		avoidT: 0,
		sink: 0,
		dead: false,
		respawn: 0
	};
}

function generate(seed: string): World {
	const r = rng(hashStr(seed)),
		nz = noise(r),
		nz2 = noise(r);
	const fbm = (x: number, y: number) => {
		let s = 0,
			a = 0.5,
			f = 1;
		for (let o = 0; o < 4; o++) {
			s += a * nz(x * f, y * f);
			a /= 2;
			f *= 2;
		}
		return s / 0.9375;
	};
	const flip = r() < 0.5;
	const P0 = [N * (0.14 + r() * 0.08), N * (0.7 + r() * 0.14)],
		P1 = [N * (0.15 + r() * 0.3), N * (0.12 + r() * 0.22)],
		P2 = [N * (0.72 + r() * 0.14), N * (0.14 + r() * 0.14)];
	// Islands sit along a Bézier arc, like the Antilles, plus a few stray cays.
	const K = 9 + ((r() * 4) | 0),
		isl: { x: number; y: number; r: number }[] = [];
	for (let i = 0; i < K; i++) {
		const t = (i + 0.5) / K + (r() - 0.5) * 0.04,
			u = 1 - t;
		let x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0] + (r() - 0.5) * 8,
			y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1] + (r() - 0.5) * 8;
		if (flip) [x, y] = [y, x];
		isl.push({ x, y, r: 3.5 + r() * 5 + (r() < 0.25 ? 3 : 0) });
	}
	for (let i = 0; i < 5; i++)
		isl.push({ x: 14 + r() * (N - 28), y: 14 + r() * (N - 28), r: 1.8 + r() * 2.2 });

	const H = new Float32Array(N * N),
		T = new Uint8Array(N * N);
	for (let y = 0; y < N; y++)
		for (let x = 0; x < N; x++) {
			let b = -9;
			for (const s of isl) {
				const d = Math.hypot(x - s.x, y - s.y) * (0.7 + 0.6 * nz2(x * 0.13, y * 0.13));
				b = Math.max(b, 1 - d / s.r);
			}
			let h = b * 0.85 + (fbm(x * 0.09, y * 0.09) - 0.5) * 0.7;
			const e = Math.min(x, y, N - 1 - x, N - 1 - y);
			if (e < 7) h -= (7 - e) * 0.1;
			if (e < 2) h = -1;
			const i = y * N + x;
			H[i] = h;
			T[i] =
				h < -0.12
					? 0
					: h < 0.06
						? 1
						: h < 0.15
							? 2
							: h < 0.36
								? 3
								: h < 0.56
									? 4
									: h < 0.74
										? 5
										: 6;
		}

	// Flood fill to label and name each island.
	const ID = new Int16Array(N * N).fill(-1),
		islands: World['islands'] = [];
	for (let i = 0; i < N * N; i++)
		if (T[i] >= 2 && ID[i] < 0) {
			const id = islands.length,
				tiles: number[] = [],
				st = [i];
			ID[i] = id;
			while (st.length) {
				const j = st.pop()!;
				tiles.push(j);
				const jx = j % N,
					jy = (j / N) | 0;
				for (const [dx, dy] of D4) {
					const k = (jy + dy) * N + jx + dx;
					if (T[k] >= 2 && ID[k] < 0) {
						ID[k] = id;
						st.push(k);
					}
				}
			}
			islands.push({ id, tiles, name: '' });
		}
	const nm = shuf([...NAMES], r);
	[...islands]
		.sort((a, b) => b.tiles.length - a.tiles.length)
		.forEach((s, i) => (s.name = PRE[(r() * PRE.length) | 0] + ' ' + nm[i % nm.length]));

	// BFS over open water from the map corner: everything placed must be reachable.
	const R = new Uint8Array(N * N),
		q = [N + 1];
	R[N + 1] = 1;
	for (let h = 0; h < q.length; h++) {
		const j = q[h],
			jx = j % N,
			jy = (j / N) | 0;
		for (const [dx, dy] of D4) {
			const nx = jx + dx,
				ny = jy + dy;
			if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
			const k = ny * N + nx;
			if (!R[k] && T[k] <= 1) {
				R[k] = 1;
				q.push(k);
			}
		}
	}
	let [sx, sy] = P0;
	if (flip) [sx, sy] = [sy, sx];
	let best = N + 1,
		bd = 1e9;
	for (let i = 0; i < N * N; i++)
		if (R[i]) {
			const d = Math.hypot((i % N) - sx, ((i / N) | 0) - sy);
			if (d < bd) {
				bd = d;
				best = i;
			}
		}
	const ship: Ship = {
		x: (best % N) + 0.5,
		y: ((best / N) | 0) + 0.5,
		vx: 0,
		vy: 0,
		a: 0.5,
		rad: 0.4
	};
	const coastal = islands.filter(
		(s) =>
			s.tiles.length >= 10 &&
			s.tiles.some((j) => {
				const jx = j % N,
					jy = (j / N) | 0;
				return D4.some(([dx, dy]) => R[(jy + dy) * N + jx + dx]);
			})
	);
	if (!coastal.length) return generate(seed + '-x');
	shuf(coastal, r);

	const tre: Treasure[] = [];
	for (let i = 0; i < 5; i++) {
		const s = coastal[i % coastal.length],
			opts = s.tiles.filter((j) => T[j] >= 2 && T[j] <= 4);
		const j = opts.length ? opts[(r() * opts.length) | 0] : s.tiles[0],
			tx = j % N,
			ty = (j / N) | 0,
			an = r() * 6.283,
			off = r() * 2.6;
		tre.push({
			x: tx,
			y: ty,
			name: s.name,
			v: (10 + ((r() * 40) | 0)) * 10,
			who: WHO[i],
			cx: tx + 0.5 + Math.cos(an) * off,
			cy: ty + 0.5 + Math.sin(an) * off,
			cr: 4,
			clue: i === 0,
			found: false
		});
	}
	const shallow: number[] = [];
	for (let i = 0; i < N * N; i++) if (R[i] && T[i] === 1) shallow.push(i);
	const bottles: Bottle[] = [];
	let tries = 0;
	while (bottles.length < 4 && tries++ < 5000 && shallow.length) {
		const j = shallow[(r() * shallow.length) | 0],
			x = (j % N) + 0.5,
			y = ((j / N) | 0) + 0.5;
		if (
			Math.hypot(x - ship.x, y - ship.y) < 10 ||
			bottles.some((b) => Math.hypot(b.x - x, b.y - y) < 14)
		)
			continue;
		bottles.push({ x, y, i: bottles.length + 1, got: false, ph: r() * 6 });
	}
	for (let i = bottles.length + 1; i < 5; i++) tre[i].clue = true;

	const obj: Obj[] = [],
		glints: World['glints'] = [];
	for (let i = 0; i < N * N; i++) {
		const t = T[i],
			q2 = r();
		if (t < 2) {
			if (q2 < 0.05) glints.push({ x: (i % N) + 0.5, y: ((i / N) | 0) + 0.5, p: r() * 6 });
			continue;
		}
		const k: Obj['k'] | null =
			(t === 4 && q2 < 0.4) || (t === 3 && q2 < 0.1) || (t === 2 && q2 < 0.04)
				? 'palm'
				: t >= 5 && q2 < 0.25
					? 'rock'
					: null;
		if (k)
			obj.push({
				x: (i % N) + 0.5 + (r() - 0.5) * 0.5,
				y: ((i / N) | 0) + 0.5 + (r() - 0.5) * 0.5,
				k,
				s: 0.8 + r() * 0.4,
				f: r()
			});
	}

	// Pre-render the whole terrain once.
	const tc = document.createElement('canvas');
	tc.width = N * TW;
	tc.height = N * TH + OY + 10;
	const g = tc.getContext('2d')!;
	g.fillStyle = rgb(DEEP);
	g.fillRect(0, 0, tc.width, tc.height);
	g.lineWidth = 0.8;
	g.lineJoin = 'round';
	const mcol: string[] = new Array(N * N);
	const poly = (pts: [number, number][], f: string) => {
		g.beginPath();
		pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
		g.closePath();
		g.fillStyle = f;
		g.fill();
	};
	for (let y = 0; y < N; y++)
		for (let x = 0; x < N; x++) {
			const i = y * N + x,
				t = T[i];
			let c: RGB;
			if (t <= 1) {
				c = mix(DEEP, SHAL, Math.max(0, Math.min(1, (H[i] + 0.6) / 0.66)));
				let near = false;
				for (let dy = -1; dy <= 1; dy++)
					for (let dx = -1; dx <= 1; dx++) {
						const nx = x + dx,
							ny = y + dy;
						if (nx >= 0 && ny >= 0 && nx < N && ny < N && T[ny * N + nx] >= 2) near = true;
					}
				if (near) c = mix(c, [205, 242, 232], 0.38);
			} else {
				const j = (r() - 0.5) * 14,
					b = BASE[t]!;
				c = [b[0] + j, b[1] + j, b[2] + j * 0.6];
			}
			mcol[i] = rgb(c);
			const [px, py0] = proj(x + 0.5, y + 0.5),
				lv = LEV[t] * EP,
				py = py0 - lv;
			if (lv) {
				poly(
					[
						[px - TW / 2, py],
						[px, py + TH / 2],
						[px, py + TH / 2 + lv],
						[px - TW / 2, py + lv]
					],
					rgb(c, 0.7)
				);
				poly(
					[
						[px, py + TH / 2],
						[px + TW / 2, py],
						[px + TW / 2, py + lv],
						[px, py + TH / 2 + lv]
					],
					rgb(c, 0.84)
				);
			}
			poly(
				[
					[px, py - TH / 2],
					[px + TW / 2, py],
					[px, py + TH / 2],
					[px - TW / 2, py]
				],
				rgb(c)
			);
			g.strokeStyle = rgb(c);
			g.stroke();
		}
	// Rival pirates patrol deep open water, well away from the start.
	const water: number[] = [];
	for (let i = 0; i < N * N; i++) if (R[i] && T[i] === 0) water.push(i);
	const foes: Foe[] = [];
	tries = 0;
	while (foes.length < 4 && tries++ < 5000 && water.length) {
		const j = water[(r() * water.length) | 0],
			x = (j % N) + 0.5,
			y = ((j / N) | 0) + 0.5;
		// The first sloop patrols nearby so a fight comes early; the rest roam farther out.
		const d = Math.hypot(x - ship.x, y - ship.y);
		if (
			(foes.length === 0 ? d < 11 || d > 18 : d < 20) ||
			foes.some((f) => Math.hypot(f.x - x, f.y - y) < 14)
		)
			continue;
		foes.push(makeFoe(x, y, foes.length % 3 === 2, r() * 6.28));
	}
	return {
		T,
		ID,
		islands,
		ship,
		tre,
		bottles,
		obj,
		glints,
		terrain: tc,
		mcol,
		foes,
		water,
		start: { x: ship.x, y: ship.y }
	};
}

export function startDoubloon(root: HTMLElement): () => void {
	const el = <T extends Element = HTMLElement>(name: string) => {
		const found = root.querySelector<T>(`[data-el="${name}"]`);
		if (!found) throw new Error(`Doubloon Cays: missing [data-el="${name}"]`);
		return found;
	};
	const frameEl = el('frame'),
		cv = el<HTMLCanvasElement>('game'),
		mini = el<HTMLCanvasElement>('mini'),
		ov = el('ov'),
		toastEl = el('toast'),
		logEl = el('log'),
		seedIn = el<HTMLInputElement>('seed'),
		bAct = el<HTMLButtonElement>('act'),
		bDig = el<HTMLButtonElement>('dig'),
		bPort = el<HTMLButtonElement>('port'),
		bStar = el<HTMLButtonElement>('star');
	const hud = {
		found: el('found'),
		gold: el('gold'),
		time: el('time'),
		place: el('place'),
		hull: el('hull')
	};
	const ctx = cv.getContext('2d')!,
		mc = mini.getContext('2d')!;
	const RM = matchMedia('(prefers-reduced-motion: reduce)');

	let G!: Game;
	let DPR = 1,
		Z = 2,
		cssW = 0,
		cssH = 0,
		armed = false,
		last = performance.now(),
		raf = 0,
		onScreen = true,
		toastT = 0,
		winT = 0;
	const keys = new Set<string>(),
		ptr = { on: false, x: 0, y: 0 };

	const tileAt = (x: number, y: number) => {
		const tx = Math.floor(x),
			ty = Math.floor(y);
		return tx < 0 || ty < 0 || tx >= N || ty >= N ? 99 : G.T[ty * N + tx];
	};
	const lift = (x: number, y: number) => (LEV[tileAt(x, y)] ?? 0) * EP;
	const active = (): Ent => (G.mode === 'foot' && G.me ? G.me : G.ship);
	const randSeed = () =>
		WORDS[(Math.random() * WORDS.length) | 0] + '-' + ((100 + Math.random() * 900) | 0);
	const fmt = (s: number) => `${(s / 60) | 0}:${String((s % 60) | 0).padStart(2, '0')}`;
	const getBest = (s: string) => {
		try {
			return Number(localStorage.getItem('dcays:' + s)) || 0;
		} catch {
			return 0;
		}
	};
	const setBest = (s: string, v: number) => {
		try {
			localStorage.setItem('dcays:' + s, String(v));
		} catch {
			// Not saved; the run still counts.
		}
	};

	function newGame(seed: string) {
		const world = generate(seed);
		const [x, y] = proj(world.ship.x, world.ship.y);
		G = {
			...world,
			seed,
			mode: 'ship',
			me: null,
			state: 'intro',
			time: 0,
			gold: 0,
			digs: 0,
			dig: 0,
			holes: [],
			chests: [],
			parts: [],
			texts: [],
			fog: new Uint8Array(N * N),
			miniT: 0,
			placeT: 0,
			wk: 0,
			cam: { x, y },
			balls: [],
			hull: HULL,
			reloadP: 0,
			reloadS: 0,
			sunk: 0,
			shake: 0,
			repairT: 0
		};
		clearTimeout(winT);
		reveal();
		drawMini();
		renderLog();
		seedIn.value = seed;
		const b = getBest(seed);
		showOv(`<h2>Five chests are buried in this chain.</h2>
			<p>Sail with WASD or the arrow keys, or press and drag on the map. Bottles in the shallows hold clues that circle an island on your chart; press F to go ashore and Space to dig.</p>
			<p>Rival pirates patrol these waters. Your cannons fire sideways: get alongside a ship and fire Q for port (left) or E for starboard (right). Repairs happen while you're ashore.</p>
			<div class="row"><button type="button" class="btn btn-lg" data-a="start">Set sail</button></div>
			<small>Seed ${esc(seed)}${b ? ` · your best ${fmt(b)}` : ''}</small>`);
		resume();
	}
	function showOv(html: string) {
		ov.innerHTML = `<div class="card">${html}</div>`;
		ov.hidden = false;
	}
	function start() {
		G.state = 'play';
		ov.hidden = true;
		armed = true;
		frameEl.focus({ preventScroll: true });
		toast(
			`Your old captain's map: a chest lies on ${G.tre[0].name}. Look for the red circle.`,
			4200
		);
	}
	function win() {
		G.state = 'won';
		const b = getBest(G.seed),
			nb = !b || G.time < b;
		if (nb) setBest(G.seed, G.time | 0);
		showOv(`<h2>All five chests recovered</h2>
			<div class="stats"><div><b>${fmt(G.time)}</b><span>${nb ? 'New best' : 'Best ' + fmt(b)}</span></div><div><b>${G.gold}</b><span>Doubloons</span></div><div><b>${G.sunk}</b><span>Ships sunk</span></div></div>
			<div class="row"><button type="button" class="btn btn-lg" data-a="new">Sail a new chain</button><button type="button" class="btn btn-lg btn-outline" data-a="replay">Replay this seed</button></div>`);
	}
	function toast(msg: string, ms = 2200) {
		toastEl.textContent = msg;
		toastEl.classList.add('on');
		clearTimeout(toastT);
		toastT = window.setTimeout(() => toastEl.classList.remove('on'), ms);
	}
	function renderLog() {
		logEl.innerHTML = G.tre
			.map(
				(t, i) =>
					`<li data-n="${i + 1}" class="${t.found ? 'done' : t.clue ? 'clue' : ''}"><b>${t.found || t.clue ? esc(t.name) : 'Unknown island'}</b><span>${
						t.found
							? `Recovered · ${t.v} doubloons`
							: t.clue
								? `Buried by ${esc(t.who)}. Dig inside the red circle.`
								: 'Find a message in a bottle to learn where.'
					}</span></li>`
			)
			.join('');
	}
	function reveal() {
		const A = active(),
			cx = Math.floor(A.x),
			cy = Math.floor(A.y);
		for (let dy = -9; dy <= 9; dy++)
			for (let dx = -9; dx <= 9; dx++) {
				const x = cx + dx,
					y = cy + dy;
				if (x >= 0 && y >= 0 && x < N && y < N && dx * dx + dy * dy <= 81) G.fog[y * N + x] = 1;
			}
	}
	function findLand() {
		const s = G.ship;
		let best: { x: number; y: number } | null = null,
			bd = 1.8;
		for (let dy = -2; dy <= 2; dy++)
			for (let dx = -2; dx <= 2; dx++) {
				const tx = Math.floor(s.x) + dx,
					ty = Math.floor(s.y) + dy,
					t = tileAt(tx, ty);
				if (!LAND(t)) continue;
				const d = Math.hypot(tx + 0.5 - s.x, ty + 0.5 - s.y) - (t === 2 ? 0.3 : 0);
				if (d < bd) {
					bd = d;
					best = { x: tx + 0.5, y: ty + 0.5 };
				}
			}
		return best;
	}
	const nearShip = () => !!G.me && Math.hypot(G.me.x - G.ship.x, G.me.y - G.ship.y) < 2;
	function act() {
		if (G.state !== 'play' || G.dig > 0) return;
		if (G.mode === 'ship') {
			const l = findLand();
			if (!l) return;
			G.ship.vx = G.ship.vy = 0;
			G.me = { x: l.x, y: l.y, rad: 0.2, walk: 0, face: 1 };
			G.mode = 'foot';
		} else if (nearShip()) {
			G.mode = 'ship';
			G.me = null;
		}
	}
	function dig() {
		if (G.state !== 'play' || G.mode !== 'foot' || !G.me || G.dig > 0) return;
		if (tileAt(G.me.x, G.me.y) >= 5) {
			toast('Too rocky to dig here.');
			return;
		}
		G.dig = 0.55;
		G.digs++;
	}
	function resolveDig() {
		const m = G.me;
		if (!m) return;
		if (!G.holes.some((h) => Math.hypot(h.x - m.x, h.y - m.y) < 0.4))
			G.holes.push({ x: m.x, y: m.y, l: lift(m.x, m.y) });
		let best: Treasure | null = null,
			bd = 1e9;
		for (const t of G.tre)
			if (!t.found) {
				const d = Math.hypot(t.x + 0.5 - m.x, t.y + 0.5 - m.y);
				if (d < bd) {
					bd = d;
					best = t;
				}
			}
		if (best && bd < 1.3) {
			best.found = true;
			best.clue = true;
			G.gold += best.v;
			G.chests.push({ x: m.x + 0.15, y: m.y + 0.15 });
			const [x, y] = proj(m.x, m.y),
				ly = y - lift(m.x, m.y);
			for (let i = 0; i < 26; i++) {
				const a = Math.random() * 6.28,
					s = 20 + Math.random() * 40;
				G.parts.push({ k: 's', x, y: ly - 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, l: 1 });
			}
			G.texts.push({ x, y: ly - 18, s: `+${best.v}`, l: 1.6 });
			toast(`Treasure! ${best.v} doubloons from ${best.name}.`);
			renderLog();
			if (G.tre.every((t) => t.found)) winT = window.setTimeout(win, 1200);
		} else
			toast(
				bd < 3.5
					? 'Hot! The sand is loose here.'
					: bd < 7
						? 'Warm. Something glints nearby.'
						: 'Cold. Just sand and crabs.'
			);
	}
	/** Screen-space angle → unit direction in world tiles. */
	function worldDir(a: number): [number, number] {
		const c = Math.cos(a),
			s = Math.sin(a),
			wx = c / TW + s / TH,
			wy = s / TH - c / TW,
			l = Math.hypot(wx, wy);
		return [wx / l, wy / l];
	}
	/** Broadside: side -1 is port (left of the heading), +1 is starboard. */
	function fire(src: Ship, side: number, foe: boolean, n: number, spread: number) {
		const base = src.a + (side * Math.PI) / 2,
			[fx, fy] = worldDir(src.a);
		for (let i = 0; i < n; i++) {
			const o = i - (n - 1) / 2,
				[dx, dy] = worldDir(base + o * 0.08 + (Math.random() - 0.5) * spread),
				x = src.x + fx * o * 0.35 + dx * 0.5,
				y = src.y + fy * o * 0.35 + dy * 0.5,
				[px, py] = proj(x, y);
			G.balls.push({
				x,
				y,
				vx: dx * BALL_SPEED,
				vy: dy * BALL_SPEED,
				t: 0,
				life: RANGE / BALL_SPEED,
				foe
			});
			for (let k = 0; k < 3; k++)
				G.parts.push({
					k: 'k',
					x: px,
					y: py - 6,
					vx: Math.cos(base) * 12 + (Math.random() - 0.5) * 8,
					vy: Math.sin(base) * 6 - 6 - Math.random() * 6,
					l: 1
				});
		}
	}
	function firePlayer(side: number) {
		if (G.state !== 'play' || G.mode !== 'ship') return;
		if (side < 0 ? G.reloadP > 0 : G.reloadS > 0) return;
		fire(G.ship, side, false, 3, 0.04);
		if (side < 0) G.reloadP = RELOAD;
		else G.reloadS = RELOAD;
	}
	function burst(wx: number, wy: number, kind: 'hit' | 'splash' | 'thud') {
		const [x, y0] = proj(wx, wy),
			y = y0 - (kind === 'thud' ? lift(wx, wy) : 0);
		if (kind === 'splash') {
			G.parts.push({ k: 'r', x, y, vx: 0, vy: 0, l: 1 });
			for (let i = 0; i < 5; i++)
				G.parts.push({
					k: 'p',
					x,
					y,
					vx: (Math.random() - 0.5) * 24,
					vy: -30 - Math.random() * 25,
					l: 0.7
				});
			return;
		}
		const n = kind === 'hit' ? 12 : 6;
		for (let i = 0; i < n; i++) {
			const a = Math.random() * 6.28,
				sp = 15 + Math.random() * 35;
			G.parts.push({
				k: kind === 'hit' && i % 2 ? 'f' : 'd',
				x,
				y: y - 6,
				vx: Math.cos(a) * sp,
				vy: Math.sin(a) * sp - 30,
				l: 1
			});
		}
		if (kind === 'hit')
			for (let i = 0; i < 4; i++)
				G.parts.push({
					k: 'k',
					x,
					y: y - 8,
					vx: (Math.random() - 0.5) * 10,
					vy: -8 - Math.random() * 8,
					l: 1.4
				});
	}
	function updateBalls(dt: number) {
		G.balls = G.balls.filter((b) => {
			b.x += b.vx * dt;
			b.y += b.vy * dt;
			b.t += dt;
			if (b.foe) {
				if (G.mode === 'ship' && Math.hypot(b.x - G.ship.x, b.y - G.ship.y) < 0.7) {
					burst(b.x, b.y, 'hit');
					G.hull--;
					G.shake = 0.35;
					if (G.hull <= 0) playerSunk();
					return false;
				}
			} else
				for (const f of G.foes)
					if (!f.dead && !f.sink && Math.hypot(b.x - f.x, b.y - f.y) < (f.big ? 0.85 : 0.7)) {
						burst(b.x, b.y, 'hit');
						f.hp--;
						f.aggro = true;
						if (f.hp <= 0) sinkFoe(f);
						return false;
					}
			if (b.t > 0.08 && LAND(tileAt(b.x, b.y))) {
				burst(b.x, b.y, 'thud');
				return false;
			}
			if (b.t >= b.life) {
				if (SEA(tileAt(b.x, b.y))) burst(b.x, b.y, 'splash');
				return false;
			}
			return true;
		});
	}
	function sinkFoe(f: Foe) {
		f.sink = 0.001;
		G.sunk++;
		const loot = (f.big ? 12 : 6) * 10 + ((Math.random() * 6) | 0) * 10;
		G.gold += loot;
		const [x, y] = proj(f.x, f.y);
		G.texts.push({ x, y: y - 30, s: `+${loot}`, l: 1.8 });
		toast(`${f.big ? 'Brigantine' : 'Sloop'} sunk! ${loot} doubloons salvaged.`);
	}
	function playerSunk() {
		const lost = Math.floor(G.gold / 40) * 10;
		G.gold -= lost;
		for (let i = 0; i < 3; i++) burst(G.ship.x, G.ship.y, 'hit');
		Object.assign(G.ship, { x: G.start.x, y: G.start.y, vx: 0, vy: 0 });
		G.hull = HULL;
		G.balls = [];
		for (const f of G.foes) f.aggro = false;
		toast(
			`Your ship went down! Salvagers towed you back${lost ? ` and kept ${lost} doubloons` : ''}.`,
			4200
		);
	}
	const randWater = (): [number, number] => {
		const j = G.water[(Math.random() * G.water.length) | 0];
		return [(j % N) + 0.5, ((j / N) | 0) + 0.5];
	};
	/** Rival captains: patrol, chase, then circle to bring a broadside to bear. */
	function updateFoes(dt: number) {
		const s = G.ship,
			[sx, sy] = proj(s.x, s.y);
		for (const f of G.foes) {
			if (f.dead) {
				if ((f.respawn -= dt) <= 0) {
					const [x, y] = randWater();
					if (Math.hypot(x - s.x, y - s.y) > 24)
						Object.assign(f, makeFoe(x, y, f.big, Math.random() * 6.28));
				}
				continue;
			}
			if (f.sink) {
				f.sink += dt;
				if (f.sink > 2.2) {
					f.dead = true;
					f.respawn = 30;
				}
				continue;
			}
			const d = Math.hypot(s.x - f.x, s.y - f.y),
				hunting = G.mode === 'ship';
			if (hunting && d < 9) f.aggro = true;
			else if (!hunting || d > 15) f.aggro = false;
			const [fx, fy] = proj(f.x, f.y);
			let ax: number,
				ay: number,
				mx = 52;
			if (f.aggro) {
				mx = 64;
				const ux = sx - fx,
					uy = sy - fy,
					ul = Math.hypot(ux, uy) || 1;
				if (d > 5) {
					ax = ux / ul;
					ay = uy / ul;
				} else {
					// Turn across the player's bearing, whichever way is closer to our heading.
					const px = -uy / ul,
						py = ux / ul,
						side = px * Math.cos(f.a) + py * Math.sin(f.a) >= 0 ? 1 : -1,
						inward = d > 3.5 ? 0.35 : d < 2.2 ? -0.35 : 0;
					ax = px * side + (ux / ul) * inward;
					ay = py * side + (uy / ul) * inward;
				}
				f.reload -= dt;
				if (f.reload <= 0 && d < RANGE * 0.95) {
					const ang = Math.atan2(uy, ux);
					for (const side of [-1, 1]) {
						let diff = ang - (f.a + (side * Math.PI) / 2);
						diff = Math.atan2(Math.sin(diff), Math.cos(diff));
						if (Math.abs(diff) < 0.3) {
							fire(f, side, true, f.big ? 3 : 2, 0.12);
							f.reload = 2.6 + Math.random() * 1.2;
							break;
						}
					}
				}
			} else {
				if (Math.hypot(f.tx - f.x, f.ty - f.y) < 1.5 || f.stuck > 2) {
					[f.tx, f.ty] = randWater();
					f.stuck = 0;
				}
				const [gx, gy] = proj(f.tx, f.ty),
					ul = Math.hypot(gx - fx, gy - fy) || 1;
				ax = (gx - fx) / ul;
				ay = (gy - fy) / ul;
			}
			if (f.avoidT > 0) {
				f.avoidT -= dt;
				const ra = f.avoid * 1.4,
					c = Math.cos(ra),
					sn = Math.sin(ra);
				[ax, ay] = [ax * c - ay * sn, ax * sn + ay * c];
			}
			const k = Math.min(1, dt * 1.2);
			f.vx += (ax * mx - f.vx) * k;
			f.vy += (ay * mx - f.vy) * k;
			if (moveEnt(f, f.vx * dt, f.vy * dt, SEA)) {
				f.stuck += dt;
				if (f.avoidT <= 0 && f.stuck > 0.4) {
					f.avoid = Math.random() < 0.5 ? -1 : 1;
					f.avoidT = 1.2;
				}
			} else f.stuck = Math.max(0, f.stuck - dt * 0.5);
			const sp = Math.hypot(f.vx, f.vy);
			if (sp > 4) {
				let da = Math.atan2(f.vy, f.vx) - f.a;
				da = Math.atan2(Math.sin(da), Math.cos(da));
				f.a += da * Math.min(1, dt * 4);
			}
			// Nudge hulls apart instead of letting them overlap.
			if (hunting && d < 0.9) {
				const nx = f.x + ((f.x - s.x) / (d || 1)) * dt * 2,
					ny = f.y + ((f.y - s.y) / (d || 1)) * dt * 2;
				if (SEA(tileAt(nx, ny))) [f.x, f.y] = [nx, ny];
			}
		}
	}
	function moveEnt(e: Ent, dx: number, dy: number, ok: (t: number) => boolean) {
		const wx = dx / TW + dy / TH,
			wy = dy / TH - dx / TW;
		let b = false;
		if (wx) {
			const nx = e.x + wx;
			if (ok(tileAt(nx + Math.sign(wx) * e.rad, e.y))) e.x = nx;
			else b = true;
		}
		if (wy) {
			const ny = e.y + wy;
			if (ok(tileAt(e.x, ny + Math.sign(wy) * e.rad))) e.y = ny;
			else b = true;
		}
		return b;
	}
	function inputDir(A: Ent): [number, number] {
		const x =
				Number(keys.has('arrowright') || keys.has('d')) -
				Number(keys.has('arrowleft') || keys.has('a')),
			y =
				Number(keys.has('arrowdown') || keys.has('s')) -
				Number(keys.has('arrowup') || keys.has('w'));
		if (!x && !y && ptr.on) {
			const [ex, ey] = proj(A.x, A.y),
				sx = (ex - G.cam.x) * Z + cssW / 2,
				sy = (ey - lift(A.x, A.y) - G.cam.y) * Z + cssH / 2,
				dx = ptr.x - sx,
				dy = ptr.y - sy,
				l = Math.hypot(dx, dy);
			if (l > 16) return [dx / l, dy / l];
		}
		const l = Math.hypot(x, y);
		return l ? [x / l, y / l] : [0, 0];
	}

	function update(dt: number) {
		for (const p of G.parts) {
			p.l -= dt * (p.k === 'w' ? 1.1 : p.k === 'r' ? 1.6 : 1.3);
			if (p.k !== 'w' && p.k !== 'r') {
				p.x += p.vx * dt;
				p.y += p.vy * dt;
				if (p.k !== 'k') p.vy += 90 * dt;
			}
		}
		G.parts = G.parts.filter((p) => p.l > 0);
		// Camera shake from a hit fades out over about a third of a second.
		G.shake = Math.max(0, G.shake - dt);
		for (const t of G.texts) {
			t.l -= dt;
			t.y -= 14 * dt;
		}
		G.texts = G.texts.filter((t) => t.l > 0);
		if (G.state === 'play') {
			G.time += dt;
			const [ix, iy] = inputDir(active());
			if (G.mode === 'ship') {
				const s = G.ship,
					f = Math.min(1, dt * (ix || iy ? 1.5 : 0.8));
				s.vx += (ix * 82 - s.vx) * f;
				s.vy += (iy * 82 - s.vy) * f;
				if (moveEnt(s, s.vx * dt, s.vy * dt, SEA)) {
					s.vx *= 0.4;
					s.vy *= 0.4;
				}
				const sp = Math.hypot(s.vx, s.vy);
				if (sp > 4) {
					let d = Math.atan2(s.vy, s.vx) - s.a;
					d = Math.atan2(Math.sin(d), Math.cos(d));
					s.a += d * Math.min(1, dt * 6);
				}
				if (sp > 25 && !RM.matches && (G.wk += dt) > 0.06) {
					G.wk = 0;
					const [x, y] = proj(s.x, s.y);
					G.parts.push({
						k: 'w',
						x: x - Math.cos(s.a) * 12,
						y: y - Math.sin(s.a) * 6 + 1,
						l: 1,
						vx: 0,
						vy: 0
					});
				}
				for (const b of G.bottles)
					if (!b.got && Math.hypot(b.x - s.x, b.y - s.y) < 1.2) {
						b.got = true;
						const t = G.tre[b.i];
						t.clue = true;
						toast(
							`Message in a bottle: "${t.who} buried a chest on ${t.name}." It's circled on your chart.`,
							4500
						);
						renderLog();
					}
			} else if (G.dig <= 0 && G.me) {
				const m = G.me;
				if (ix) m.face = Math.sign(ix);
				moveEnt(m, ix * 46 * dt, iy * 46 * dt, LAND);
				m.walk = ix || iy ? m.walk + dt : 0;
			}
			G.reloadP = Math.max(0, G.reloadP - dt);
			G.reloadS = Math.max(0, G.reloadS - dt);
			updateFoes(dt);
			updateBalls(dt);
			if (G.mode === 'foot' && G.hull < HULL && (G.repairT += dt) > 2) {
				G.repairT = 0;
				G.hull++;
				if (G.hull === HULL) toast('Hull fully repaired.');
			}
			if (G.dig > 0) {
				G.dig -= dt;
				if (G.dig <= 0) resolveDig();
			}
		}
		const A = active();
		reveal();
		if ((G.placeT -= dt) < 0) {
			G.placeT = 0.12;
			let nm = 'Open sea',
				bd = 9;
			const cx = Math.floor(A.x),
				cy = Math.floor(A.y);
			for (let dy = -3; dy <= 3; dy++)
				for (let dx = -3; dx <= 3; dx++) {
					const x = cx + dx,
						y = cy + dy;
					if (x < 0 || y < 0 || x >= N || y >= N) continue;
					const id = G.ID[y * N + x],
						d = dx * dx + dy * dy;
					if (id >= 0 && d < bd) {
						bd = d;
						nm = G.islands[id].name;
					}
				}
			hud.place.textContent = nm;
			hud.found.textContent = `${G.tre.filter((t) => t.found).length}/5`;
			hud.gold.textContent = String(G.gold);
			hud.time.textContent = fmt(G.time);
			const can = G.mode === 'ship' ? !!findLand() : nearShip();
			bAct.textContent = G.mode === 'ship' ? 'Go ashore' : 'Board ship';
			bAct.disabled = !can || G.state !== 'play';
			bDig.hidden = G.mode !== 'foot';
			bAct.hidden = G.mode === 'ship' && !can;
			hud.hull.textContent = `${G.hull}/${HULL}`;
			hud.hull.parentElement?.classList.toggle('low', G.hull <= 3);
			bPort.hidden = bStar.hidden = G.mode !== 'ship';
			bPort.disabled = G.reloadP > 0 || G.state !== 'play';
			bStar.disabled = G.reloadS > 0 || G.state !== 'play';
		}
		if ((G.miniT -= dt) < 0) {
			G.miniT = 0.25;
			drawMini();
		}
		const [ex, ey] = proj(A.x, A.y),
			k = Math.min(1, dt * 5);
		G.cam.x += (ex - G.cam.x) * k;
		G.cam.y += (ey - lift(A.x, A.y) - G.cam.y) * k;
	}

	function drawMini() {
		const w = mini.width,
			h = mini.height;
		if (!w) return;
		const k = w / 180,
			s = 0.9;
		mc.setTransform(1, 0, 0, 1, 0, 0);
		// Follows the site theme: the canvas's CSS background is var(--muted).
		mc.fillStyle = getComputedStyle(mini).backgroundColor || '#f5f5f5';
		mc.fillRect(0, 0, w, h);
		mc.setTransform(k, 0, 0, k, 0, h / 2 - 50 * k);
		for (let i = 0; i < N * N; i++) {
			if (!G.fog[i]) continue;
			const x = i % N,
				y = (i / N) | 0;
			mc.fillStyle = G.mcol[i];
			mc.fillRect((x - y) * s + 90 - s, (x + y) * s * 0.5 + 5 - s * 0.5, s * 2 + 0.4, s + 0.4);
		}
		const mp = (x: number, y: number): [number, number] => [
			(x - y) * s + 90,
			(x + y) * s * 0.5 + 5
		];
		mc.lineWidth = 1;
		mc.strokeStyle = BRAND;
		for (const t of G.tre) {
			if (t.found) {
				const [a, b] = mp(t.x + 0.5, t.y + 0.5);
				mc.setLineDash([]);
				mc.lineWidth = 1.4;
				mc.beginPath();
				mc.moveTo(a - 2.5, b - 2.5);
				mc.lineTo(a + 2.5, b + 2.5);
				mc.moveTo(a + 2.5, b - 2.5);
				mc.lineTo(a - 2.5, b + 2.5);
				mc.stroke();
				mc.lineWidth = 1;
			} else if (t.clue) {
				const [x, y] = mp(t.cx, t.cy);
				mc.setLineDash([2, 1.5]);
				mc.beginPath();
				mc.ellipse(x, y, t.cr * s * 1.414, t.cr * s * 0.707, 0, 0, 7);
				mc.stroke();
			}
		}
		mc.setLineDash([]);
		mc.fillStyle = '#fff';
		for (const b of G.bottles)
			if (!b.got && G.fog[Math.floor(b.y) * N + Math.floor(b.x)]) {
				const [x, y] = mp(b.x, b.y);
				mc.beginPath();
				mc.arc(x, y, 1.6, 0, 7);
				mc.fill();
			}
		const A = active();
		for (const f of G.foes)
			if (!f.dead && !f.sink && Math.hypot(f.x - A.x, f.y - A.y) < 10) {
				const [x, y] = mp(f.x, f.y);
				mc.fillStyle = BRAND;
				mc.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
			}
		const [sx, sy] = mp(G.ship.x, G.ship.y);
		mc.fillStyle = '#0a0a0a';
		mc.strokeStyle = '#fff';
		mc.beginPath();
		mc.arc(sx, sy, 2.6, 0, 7);
		mc.fill();
		mc.stroke();
		if (G.me) {
			const [x, y] = mp(G.me.x, G.me.y);
			mc.fillStyle = BRAND;
			mc.beginPath();
			mc.arc(x, y, 2.2, 0, 7);
			mc.fill();
		}
	}

	function drawPalm(x: number, y: number, s: number, f: number, tm: number) {
		ctx.fillStyle = 'rgba(0,0,0,.16)';
		ctx.beginPath();
		ctx.ellipse(x + 3 * s, y, 6 * s, 2.2 * s, 0, 0, 7);
		ctx.fill();
		const lean = (f - 0.5) * 9 * s,
			tx = x + lean,
			ty = y - 17 * s,
			sw = RM.matches ? 0 : Math.sin(tm * 1.3 + f * 6) * 0.07;
		ctx.lineCap = 'round';
		ctx.strokeStyle = '#7a5530';
		ctx.lineWidth = 2.2 * s;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.quadraticCurveTo(x + lean * 0.2, y - 9 * s, tx, ty);
		ctx.stroke();
		for (let i = 0; i < 6; i++) {
			const a = (i / 6) * 6.283 + f * 3 + sw,
				ex = tx + Math.cos(a) * 9 * s,
				ey = ty + Math.sin(a) * 4 * s + 3 * s;
			ctx.strokeStyle = i % 2 ? '#2f7a2c' : '#4fa23c';
			ctx.lineWidth = 2.6 * s;
			ctx.beginPath();
			ctx.moveTo(tx, ty);
			ctx.quadraticCurveTo((tx + ex) / 2, ty - 3.5 * s, ex, ey);
			ctx.stroke();
		}
		ctx.fillStyle = '#5a3a1c';
		ctx.beginPath();
		ctx.arc(tx - 1, ty + 1.6, 1.3 * s, 0, 7);
		ctx.arc(tx + 1.4, ty + 1.4, 1.3 * s, 0, 7);
		ctx.fill();
	}
	function drawRock(x: number, y: number, s: number) {
		ctx.fillStyle = '#7f796b';
		ctx.beginPath();
		ctx.moveTo(x - 5 * s, y);
		ctx.lineTo(x - 3 * s, y - 5 * s);
		ctx.lineTo(x + 1 * s, y - 7 * s);
		ctx.lineTo(x + 5 * s, y - 3 * s);
		ctx.lineTo(x + 5 * s, y);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = '#a39d8c';
		ctx.beginPath();
		ctx.moveTo(x - 3 * s, y - 5 * s);
		ctx.lineTo(x + 1 * s, y - 7 * s);
		ctx.lineTo(x + 1 * s, y - 2 * s);
		ctx.closePath();
		ctx.fill();
	}
	function drawBottle(x: number, y: number, ph: number, tm: number) {
		const m = !RM.matches,
			b = m ? Math.sin(tm * 2 + ph) * 1.2 : 0;
		ctx.strokeStyle = 'rgba(255,255,255,.6)';
		ctx.lineWidth = 0.9;
		ctx.beginPath();
		ctx.ellipse(x, y + 1, 6 + (m ? Math.sin(tm * 2 + ph) : 0), 2.4, 0, 0, 7);
		ctx.stroke();
		ctx.save();
		ctx.translate(x, y - 2 + b);
		ctx.rotate(-0.5 + (m ? Math.sin(tm * 1.5 + ph) * 0.2 : 0));
		ctx.fillStyle = '#3f8f6a';
		ctx.beginPath();
		ctx.ellipse(0, 0, 4.4, 2.3, 0, 0, 7);
		ctx.fill();
		ctx.fillRect(3, -1, 3, 2);
		ctx.fillStyle = '#c9a46b';
		ctx.fillRect(5.6, -1, 1.6, 2);
		ctx.fillStyle = '#f3ead6';
		ctx.fillRect(-2.2, -0.9, 3.4, 1.8);
		ctx.restore();
	}
	function drawChest(x: number, y: number) {
		ctx.fillStyle = '#8a5326';
		ctx.beginPath();
		ctx.moveTo(x - 5, y - 6);
		ctx.lineTo(x - 4, y - 11);
		ctx.lineTo(x + 6, y - 11);
		ctx.lineTo(x + 5, y - 6);
		ctx.fill();
		ctx.fillStyle = '#6a3d1c';
		ctx.fillRect(x - 5, y - 6, 10, 6);
		ctx.fillStyle = '#f5c542';
		ctx.beginPath();
		ctx.ellipse(x, y - 6, 4.6, 1.8, 0, 0, 7);
		ctx.fill();
		ctx.fillStyle = '#d9a63a';
		ctx.fillRect(x - 1, y - 6, 2, 6);
	}
	function drawShip(
		x: number,
		y: number,
		a: number,
		tm: number,
		sail = '#f7f0e1',
		trim = '#bfae8c',
		flag = BRAND,
		sc = 1
	) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(sc, sc);
		x = 0;
		y = 0;
		const c = Math.cos(a),
			s = Math.sin(a),
			P = (u: number, v: number, z = 0): [number, number] => [
				x + u * c - v * s,
				y + (u * s + v * c) * 0.5 - z
			];
		const poly = (pts: [number, number][], f: string, st?: string) => {
			ctx.beginPath();
			pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
			ctx.closePath();
			ctx.fillStyle = f;
			ctx.fill();
			if (st) {
				ctx.strokeStyle = st;
				ctx.lineWidth = 0.8;
				ctx.stroke();
			}
		};
		const hull: [number, number][] = [
			[14, 0],
			[8, -5],
			[-9, -5],
			[-12, 0],
			[-9, 5],
			[8, 5]
		];
		ctx.fillStyle = 'rgba(8,40,55,.32)';
		ctx.beginPath();
		ctx.ellipse(x, y + 1, 15, 6, 0, 0, 7);
		ctx.fill();
		poly(
			hull.map(([u, v]) => P(u * 0.9, v * 0.85, 0)),
			'#4a2a15'
		);
		poly(
			hull.map(([u, v]) => P(u, v, 4)),
			'#a86a37',
			'#3d2210'
		);
		poly(
			(
				[
					[9, 0],
					[6, -3],
					[-7, -3],
					[-9, 0],
					[-7, 3],
					[6, 3]
				] as [number, number][]
			).map(([u, v]) => P(u, v, 4.2)),
			'#c58b52'
		);
		const m0 = P(0, 0, 4),
			m1 = P(0, 0, 27);
		ctx.strokeStyle = '#3b2414';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(m0[0], m0[1]);
		ctx.lineTo(m1[0], m1[1]);
		ctx.stroke();
		const sk = c * 2.5,
			bw = 9,
			top = m1[1] + 3,
			bot = m0[1] - 5,
			bl = RM.matches ? 0 : Math.sin(tm * 3) * 0.6;
		ctx.beginPath();
		ctx.moveTo(m1[0] - bw, top);
		ctx.lineTo(m1[0] + bw, top);
		ctx.quadraticCurveTo(m1[0] + bw + sk + 1.5, (top + bot) / 2, m0[0] + bw + sk, bot);
		ctx.quadraticCurveTo(m0[0] + sk * 1.5, bot + 3 + bl, m0[0] - bw + sk, bot);
		ctx.quadraticCurveTo(m1[0] - bw + sk - 1.5, (top + bot) / 2, m1[0] - bw, top);
		ctx.fillStyle = sail;
		ctx.fill();
		ctx.strokeStyle = trim;
		ctx.lineWidth = 0.8;
		ctx.stroke();
		ctx.strokeStyle = '#3b2414';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(m1[0] - bw - 1, top);
		ctx.lineTo(m1[0] + bw + 1, top);
		ctx.stroke();
		ctx.fillStyle = flag;
		ctx.beginPath();
		ctx.moveTo(m1[0], m1[1]);
		ctx.lineTo(m1[0] - c * 7, m1[1] + 1.5 - s * 2);
		ctx.lineTo(m1[0], m1[1] + 3.5);
		ctx.fill();
		ctx.restore();
	}
	function drawMe(x: number, y: number, m: Pirate) {
		ctx.fillStyle = 'rgba(0,0,0,.25)';
		ctx.beginPath();
		ctx.ellipse(x, y, 4, 1.6, 0, 0, 7);
		ctx.fill();
		const st = Math.sin(m.walk * 14),
			bob = Math.abs(st);
		ctx.fillStyle = '#2b2620';
		ctx.fillRect(x - 2.5, y - 5 - (st > 0 ? 0.9 : 0), 2, 5);
		ctx.fillRect(x + 0.5, y - 5 - (st < 0 ? 0.9 : 0), 2, 5);
		const by = y - 5 - bob;
		ctx.fillStyle = '#f3ead6';
		ctx.fillRect(x - 3, by - 6, 6, 6);
		ctx.fillStyle = '#3a2a1a';
		ctx.fillRect(x - 3, by - 1.6, 6, 1.6);
		ctx.fillStyle = '#d9a576';
		ctx.beginPath();
		ctx.arc(x, by - 8.6, 2.8, 0, 7);
		ctx.fill();
		ctx.fillStyle = BRAND;
		ctx.beginPath();
		ctx.arc(x, by - 9.2, 2.9, Math.PI, 0);
		ctx.fill();
		ctx.fillRect(x - m.face * 3.6 - 1, by - 9.6, 2.2, 1.5);
		if (G.dig > 0) {
			const ph = Math.sin((0.55 - G.dig) * 22);
			ctx.strokeStyle = '#5b4128';
			ctx.lineWidth = 1.3;
			ctx.beginPath();
			ctx.moveTo(x + 3, by - 5);
			ctx.lineTo(x + 6, by + 3 + ph * 2);
			ctx.stroke();
			ctx.fillStyle = '#9aa0a6';
			ctx.fillRect(x + 5, by + 3 + ph * 2, 3, 2);
		}
	}

	function draw(tm: number) {
		const W = cv.width,
			H = cv.height,
			k = DPR * Z;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.fillStyle = rgb(DEEP);
		ctx.fillRect(0, 0, W, H);
		const shake = G.shake > 0 && !RM.matches ? G.shake * 10 : 0,
			jx = (Math.random() - 0.5) * shake,
			jy = (Math.random() - 0.5) * shake;
		ctx.setTransform(
			k,
			0,
			0,
			k,
			Math.round(W / 2 - (G.cam.x + jx) * k),
			Math.round(H / 2 - (G.cam.y + jy) * k)
		);
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(G.terrain, 0, 0);
		const hw = W / k / 2 + 40,
			hh = H / k / 2 + 50,
			cx = G.cam.x,
			cy = G.cam.y,
			vis = (x: number, y: number) => x > cx - hw && x < cx + hw && y > cy - hh && y < cy + hh + 30;
		if (!RM.matches) {
			ctx.strokeStyle = '#fff';
			ctx.lineWidth = 1;
			for (const gl of G.glints) {
				const [x, y] = proj(gl.x, gl.y);
				if (!vis(x, y)) continue;
				const a = Math.sin(tm * 1.6 + gl.p);
				if (a < 0.6) continue;
				ctx.globalAlpha = (a - 0.6) * 2;
				ctx.beginPath();
				ctx.moveTo(x - 3, y);
				ctx.lineTo(x + 3, y);
				ctx.stroke();
			}
			ctx.globalAlpha = 1;
		}
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 1;
		for (const p of G.parts)
			if (p.k === 'w') {
				ctx.globalAlpha = p.l * 0.6;
				ctx.beginPath();
				ctx.ellipse(p.x, p.y, 3 + (1 - p.l) * 7, 1.4 + (1 - p.l) * 3, 0, 0, 7);
				ctx.stroke();
			}
		ctx.globalAlpha = 1;
		ctx.setLineDash([4, 3]);
		ctx.lineWidth = 1.3;
		ctx.strokeStyle = 'rgba(222,66,34,.9)';
		for (const t of G.tre)
			if (t.clue && !t.found) {
				const [x, y] = proj(t.cx, t.cy);
				ctx.beginPath();
				ctx.ellipse(x, y - 6, t.cr * TW * 0.7071, t.cr * TH * 0.7071, 0, 0, 7);
				ctx.stroke();
			}
		ctx.setLineDash([]);
		ctx.fillStyle = 'rgba(74,50,26,.8)';
		for (const h of G.holes) {
			const [x, y] = proj(h.x, h.y);
			ctx.beginPath();
			ctx.ellipse(x, y - h.l, 4, 1.8, 0, 0, 7);
			ctx.fill();
		}
		// Broadside guides appear when a rival is near: bright = loaded.
		if (
			G.mode === 'ship' &&
			G.state === 'play' &&
			G.foes.some((f) => !f.dead && !f.sink && Math.hypot(f.x - G.ship.x, f.y - G.ship.y) < 10)
		) {
			const s = G.ship,
				[x0, y0] = proj(s.x, s.y);
			ctx.setLineDash([3, 4]);
			ctx.lineWidth = 1;
			for (const side of [-1, 1]) {
				const ready = side < 0 ? G.reloadP <= 0 : G.reloadS <= 0,
					[dx, dy] = worldDir(s.a + (side * Math.PI) / 2),
					[x1, y1] = proj(s.x + dx * RANGE, s.y + dy * RANGE);
				ctx.strokeStyle = ready ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.18)';
				ctx.beginPath();
				ctx.moveTo(x0, y0);
				ctx.lineTo(x1, y1);
				ctx.stroke();
			}
			ctx.setLineDash([]);
		}
		// Depth-sort sprites by x+y so nearer things draw over farther ones.
		const items: [number, () => void][] = [];
		for (const o of G.obj) {
			const [x, y] = proj(o.x, o.y);
			if (!vis(x, y)) continue;
			const l = lift(o.x, o.y);
			items.push([
				o.x + o.y,
				o.k === 'palm' ? () => drawPalm(x, y - l, o.s, o.f, tm) : () => drawRock(x, y - l, o.s)
			]);
		}
		for (const b of G.bottles)
			if (!b.got) {
				const [x, y] = proj(b.x, b.y);
				if (vis(x, y)) items.push([b.x + b.y, () => drawBottle(x, y, b.ph, tm)]);
			}
		for (const c of G.chests) {
			const [x, y] = proj(c.x, c.y),
				l = lift(c.x, c.y);
			items.push([c.x + c.y, () => drawChest(x, y - l)]);
		}
		{
			const s = G.ship,
				[x, y] = proj(s.x, s.y);
			items.push([
				s.x + s.y + 0.3,
				() => drawShip(x, y + (RM.matches ? 0 : Math.sin(tm * 2.2) * 0.7), s.a, tm)
			]);
		}
		if (G.me) {
			const m = G.me,
				[x, y] = proj(m.x, m.y),
				l = lift(m.x, m.y);
			items.push([m.x + m.y, () => drawMe(x, y - l, m)]);
		}
		for (const f of G.foes) {
			if (f.dead) continue;
			const [x, y] = proj(f.x, f.y);
			if (!vis(x, y)) continue;
			items.push([
				f.x + f.y + 0.3,
				() => {
					const sk = f.sink;
					ctx.globalAlpha = sk ? Math.max(0, 1 - sk / 2.2) : 1;
					const bob = RM.matches ? 0 : Math.sin(tm * 2.2 + f.tx) * 0.7;
					drawShip(
						x,
						y + (sk ? sk * 7 : bob),
						f.a + sk * 0.5,
						tm,
						'#3d3b37',
						'#1d1c1a',
						'#111',
						f.big ? 1.2 : 1
					);
					ctx.globalAlpha = 1;
				}
			]);
		}
		for (const b of G.balls) {
			const [x, y] = proj(b.x, b.y);
			if (!vis(x, y)) continue;
			const z = Math.sin((b.t / b.life) * Math.PI) * 10 + 4;
			items.push([
				b.x + b.y + 0.5,
				() => {
					ctx.fillStyle = 'rgba(0,0,0,.25)';
					ctx.beginPath();
					ctx.ellipse(x, y, 1.8, 0.8, 0, 0, 7);
					ctx.fill();
					ctx.fillStyle = '#1a1a1a';
					ctx.beginPath();
					ctx.arc(x, y - z, 1.7, 0, 7);
					ctx.fill();
				}
			]);
		}
		items.sort((a, b) => a[0] - b[0]);
		for (const it of items) it[1]();
		// Hit point bars: rivals when engaged or damaged, your hull when damaged.
		const bar = (wx: number, wy: number, v: number, max: number, h: number, col: string) => {
			const [x, y] = proj(wx, wy),
				w = 18;
			if (!vis(x, y)) return;
			ctx.fillStyle = 'rgba(0,0,0,.55)';
			ctx.fillRect(x - w / 2 - 1, y - h - 1, w + 2, 4);
			ctx.fillStyle = col;
			ctx.fillRect(x - w / 2, y - h, (w * Math.max(0, v)) / max, 2);
		};
		for (const f of G.foes)
			if (!f.dead && !f.sink && (f.aggro || f.hp < f.max))
				bar(f.x, f.y, f.hp, f.max, f.big ? 40 : 35, BRAND);
		if (G.hull < HULL) bar(G.ship.x, G.ship.y, G.hull, HULL, 35, '#fafafa');
		for (const p of G.parts) {
			if (p.k === 'w') continue;
			ctx.globalAlpha = Math.max(0, Math.min(1, p.l));
			if (p.k === 'r') {
				ctx.strokeStyle = '#fff';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.ellipse(p.x, p.y, 2 + (1 - p.l) * 8, 1 + (1 - p.l) * 3.5, 0, 0, 7);
				ctx.stroke();
			} else if (p.k === 'k') {
				ctx.fillStyle = 'rgba(225,225,220,.75)';
				ctx.beginPath();
				ctx.arc(p.x, p.y, 2 + Math.max(0, 1.4 - p.l) * 3, 0, 7);
				ctx.fill();
			} else {
				ctx.fillStyle =
					p.k === 's'
						? p.l > 0.5
							? '#ffe27a'
							: '#f5c542'
						: p.k === 'f'
							? p.l > 0.6
								? '#ffd166'
								: BRAND
							: p.k === 'p'
								? '#ffffff'
								: '#6b4a2a';
				ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
			}
		}
		ctx.globalAlpha = 1;
		ctx.font = '700 9px Geist, sans-serif';
		ctx.textAlign = 'center';
		for (const t of G.texts) {
			ctx.globalAlpha = Math.min(1, t.l);
			ctx.fillStyle = '#3a2a1a';
			ctx.fillText(t.s, t.x + 0.6, t.y + 0.6);
			ctx.fillStyle = '#ffd34d';
			ctx.fillText(t.s, t.x, t.y);
		}
		ctx.globalAlpha = 1;
	}

	// ---- Loop: runs only while visible -------------------------------------
	const running = () => onScreen && !document.hidden;
	function loop(now: number) {
		raf = 0;
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		if (cv.width) {
			update(dt);
			draw(now / 1000);
		}
		if (running()) raf = requestAnimationFrame(loop);
	}
	function resume() {
		if (raf || !running()) return;
		last = performance.now();
		raf = requestAnimationFrame(loop);
	}
	function pause() {
		cancelAnimationFrame(raf);
		raf = 0;
		keys.clear();
	}

	const ro = new ResizeObserver(() => {
		const r = frameEl.getBoundingClientRect();
		cssW = r.width;
		cssH = r.height;
		DPR = Math.min(2, devicePixelRatio || 1);
		cv.width = Math.round(cssW * DPR);
		cv.height = Math.round(cssH * DPR);
		Z = Math.round(Math.max(1.4, Math.min(2.6, Math.min(cssW / 380, cssH / 250))) * 10) / 10;
		mini.width = Math.round(mini.clientWidth * DPR);
		mini.height = Math.round(mini.clientHeight * DPR);
		if (G) {
			drawMini();
			draw(performance.now() / 1000);
		}
	});
	ro.observe(frameEl);
	const io = new IntersectionObserver(([entry]) => {
		onScreen = entry.isIntersecting;
		if (onScreen) resume();
		else pause();
	});
	io.observe(frameEl);

	// ---- Input --------------------------------------------------------------
	const onVis = () => (document.hidden ? pause() : resume());
	const onKeyDown = (e: KeyboardEvent) => {
		if (!G || !armed || (e.target as Element | null)?.closest?.('input,textarea,select')) return;
		const k = e.key.toLowerCase();
		if (G.state !== 'play') {
			if (k === 'enter' && G.state === 'intro') {
				e.preventDefault();
				start();
			}
			return;
		}
		if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
		keys.add(k);
		if (!e.repeat) {
			if (k === 'f') act();
			if (k === 'q') firePlayer(-1);
			if (k === 'e') firePlayer(1);
			if (k === ' ') dig();
		}
	};
	const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
	const onBlur = () => keys.clear();
	const onDocDown = (e: PointerEvent) => (armed = frameEl.contains(e.target as Node));
	const setPtr = (e: PointerEvent) => {
		const r = frameEl.getBoundingClientRect();
		ptr.x = e.clientX - r.left;
		ptr.y = e.clientY - r.top;
	};
	const onDown = (e: PointerEvent) => {
		ptr.on = true;
		setPtr(e);
		cv.setPointerCapture(e.pointerId);
	};
	const onMove = (e: PointerEvent) => ptr.on && setPtr(e);
	const onUp = () => (ptr.on = false);
	const onOv = (e: Event) => {
		const a = (e.target as Element | null)?.closest<HTMLElement>('[data-a]')?.dataset.a;
		if (a === 'start') start();
		else if (a === 'new') newGame(randSeed());
		else if (a === 'replay') newGame(G.seed);
	};
	const onAct = () => {
		act();
		armed = true;
	};
	const onDigBtn = () => {
		dig();
		armed = true;
	};
	const onSeed = (e: Event) => {
		e.preventDefault();
		const s = seedIn.value
			.toLowerCase()
			.replace(/[^a-z0-9-]/g, '')
			.slice(0, 24);
		newGame(s || randSeed());
	};
	const onNew = () => newGame(randSeed());
	const copyBtn = el<HTMLButtonElement>('copy'),
		form = el<HTMLFormElement>('seedForm'),
		newBtn = el<HTMLButtonElement>('new');
	const onCopy = async () => {
		try {
			await navigator.clipboard.writeText(G.seed);
			copyBtn.textContent = 'Copied';
		} catch {
			copyBtn.textContent = G.seed;
		}
		setTimeout(() => (copyBtn.textContent = 'Copy seed'), 1600);
	};

	document.addEventListener('visibilitychange', onVis);
	window.addEventListener('keydown', onKeyDown);
	window.addEventListener('keyup', onKeyUp);
	window.addEventListener('blur', onBlur);
	document.addEventListener('pointerdown', onDocDown);
	cv.addEventListener('pointerdown', onDown);
	cv.addEventListener('pointermove', onMove);
	cv.addEventListener('pointerup', onUp);
	cv.addEventListener('pointercancel', onUp);
	ov.addEventListener('click', onOv);
	bAct.addEventListener('click', onAct);
	bDig.addEventListener('click', onDigBtn);
	const onPort = () => {
		firePlayer(-1);
		armed = true;
	};
	const onStar = () => {
		firePlayer(1);
		armed = true;
	};
	bPort.addEventListener('click', onPort);
	bStar.addEventListener('click', onStar);
	form.addEventListener('submit', onSeed);
	newBtn.addEventListener('click', onNew);
	copyBtn.addEventListener('click', onCopy);

	const h = location.hash.slice(1);
	newGame(/^[a-z0-9-]{1,24}$/i.test(h) ? h.toLowerCase() : randSeed());

	return () => {
		pause();
		clearTimeout(toastT);
		clearTimeout(winT);
		ro.disconnect();
		io.disconnect();
		document.removeEventListener('visibilitychange', onVis);
		window.removeEventListener('keydown', onKeyDown);
		window.removeEventListener('keyup', onKeyUp);
		window.removeEventListener('blur', onBlur);
		document.removeEventListener('pointerdown', onDocDown);
	};
}
