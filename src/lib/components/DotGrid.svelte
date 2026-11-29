<script lang="ts">
	import { interactiveMotionAllowed } from '$lib/actions/motion';

	/** Distance between dot centres, in CSS pixels. */
	const SPACING = 22;
	/** Resting dot radius. */
	const BASE_RADIUS = 1;
	/** How far from the pointer the bulge reaches. */
	const REACH = 130;
	/** Radius multiplier for the dot right under the pointer. */
	const MAX_SCALE = 2.6;
	/** Dot opacity at rest: a faint texture, not a pattern. */
	const REST_ALPHA = 0.12;
	/** Extra opacity right under the pointer, so the bulge reads as a soft hint. */
	const HOVER_ALPHA = 0.22;
	/** How far dots are pushed outward at the bulge's strongest point. */
	const PUSH = 7;

	let canvas = $state<HTMLCanvasElement | null>(null);

	// Fixed full-viewport dot grid behind the page. Static by default;
	// it only animates in response to the pointer (no idle motion), and
	// on touch or reduced-motion it stays a plain static grid.
	$effect(() => {
		if (!canvas) return;
		const el = canvas;
		const ctx = el.getContext('2d');
		if (!ctx) return;

		const interactive = interactiveMotionAllowed();

		let width = 0;
		let height = 0;
		let dpr = 1;
		let colour = '';

		// Target pointer position and bulge strength, and the eased values
		// actually drawn, so the bulge glides rather than snapping.
		let targetX = -9999;
		let targetY = -9999;
		let targetStrength = 0;
		let x = targetX;
		let y = targetY;
		let strength = 0;
		let frame: number | null = null;

		const readColour = () => {
			colour = getComputedStyle(el).color;
		};

		const size = () => {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			width = window.innerWidth;
			height = window.innerHeight;
			el.width = Math.round(width * dpr);
			el.height = Math.round(height * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};

		const draw = () => {
			ctx.clearRect(0, 0, width, height);
			ctx.fillStyle = colour;

			const offset = SPACING / 2;
			for (let gy = offset; gy < height + SPACING; gy += SPACING) {
				for (let gx = offset; gx < width + SPACING; gx += SPACING) {
					let px = gx;
					let py = gy;
					let r = BASE_RADIUS;
					let alpha = REST_ALPHA;

					if (strength > 0.001) {
						const dx = gx - x;
						const dy = gy - y;
						const dist = Math.hypot(dx, dy);
						if (dist < REACH) {
							const t = 1 - dist / REACH;
							const ease = t * t * (3 - 2 * t) * strength; // smoothstep
							r = BASE_RADIUS * (1 + (MAX_SCALE - 1) * ease);
							alpha = REST_ALPHA + HOVER_ALPHA * ease;
							// Push outward like a lens; strongest midway out so the
							// centre dot stays put and the edge blends into the grid.
							if (dist > 0.01) {
								const push = PUSH * ease * (1 - ease) * 4 * t;
								px += (dx / dist) * push;
								py += (dy / dist) * push;
							}
						}
					}

					ctx.globalAlpha = alpha;
					ctx.beginPath();
					ctx.arc(px, py, r, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			ctx.globalAlpha = 1;
		};

		const tick = () => {
			const k = 0.18;
			x += (targetX - x) * k;
			y += (targetY - y) * k;
			strength += (targetStrength - strength) * k;
			draw();

			const settled =
				Math.abs(targetX - x) < 0.3 &&
				Math.abs(targetY - y) < 0.3 &&
				Math.abs(targetStrength - strength) < 0.005;
			if (settled) {
				x = targetX;
				y = targetY;
				strength = targetStrength;
				draw();
				frame = null;
			} else {
				frame = requestAnimationFrame(tick);
			}
		};

		const kick = () => {
			if (frame === null) frame = requestAnimationFrame(tick);
		};

		const onMove = (event: MouseEvent) => {
			targetX = event.clientX;
			targetY = event.clientY;
			// Jump straight to the pointer when the bulge is entering from
			// nothing, so it doesn't slide in from the last exit point.
			if (strength < 0.01) {
				x = targetX;
				y = targetY;
			}
			targetStrength = 1;
			kick();
		};

		const onLeave = () => {
			targetStrength = 0;
			kick();
		};

		const onResize = () => {
			size();
			draw();
		};

		// Recolour when the theme switches (the .dark class on <html>).
		const themeObserver = new MutationObserver(() => {
			readColour();
			draw();
		});
		themeObserver.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['class']
		});

		readColour();
		size();
		draw();

		window.addEventListener('resize', onResize);
		if (interactive) {
			window.addEventListener('mousemove', onMove, { passive: true });
			document.documentElement.addEventListener('mouseleave', onLeave);
		}

		return () => {
			if (frame !== null) cancelAnimationFrame(frame);
			themeObserver.disconnect();
			window.removeEventListener('resize', onResize);
			window.removeEventListener('mousemove', onMove);
			document.documentElement.removeEventListener('mouseleave', onLeave);
		};
	});
</script>

<canvas class="dot-grid" bind:this={canvas} aria-hidden="true"></canvas>

<style>
	.dot-grid {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: -1;
		pointer-events: none;
		/* Dot colour; the canvas reads this and redraws on theme change. */
		color: var(--muted-foreground);
	}
</style>
