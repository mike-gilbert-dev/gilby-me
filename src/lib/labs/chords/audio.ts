/** A short plucked strum through Web Audio. Call from a click handler. */

let ctx: AudioContext | null = null;

export function strum(pitches: number[]) {
	if (!pitches.length) return;
	try {
		ctx ??= new AudioContext();
		void ctx.resume();
		const out = ctx.createDynamicsCompressor();
		out.connect(ctx.destination);
		const t0 = ctx.currentTime + 0.03;
		const amp = 0.22 / Math.sqrt(pitches.length);

		pitches.forEach((midi, k) => {
			const c = ctx!;
			const t = t0 + k * 0.045;
			const freq = 440 * 2 ** ((midi - 69) / 12);
			const lp = c.createBiquadFilter();
			lp.type = 'lowpass';
			lp.frequency.setValueAtTime(Math.min(6000, freq * 8), t);
			lp.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.5), t + 1.2);
			const env = c.createGain();
			env.gain.setValueAtTime(0, t);
			env.gain.linearRampToValueAtTime(amp, t + 0.004);
			env.gain.exponentialRampToValueAtTime(0.0004, t + 2.4);
			const partials: [OscillatorType, number, number][] = [
				['triangle', 1, 1],
				['sawtooth', 1, 0.25],
				['sine', 2, 0.3]
			];
			for (const [type, mult, level] of partials) {
				const osc = c.createOscillator();
				const g = c.createGain();
				osc.type = type;
				osc.frequency.value = freq * mult;
				g.gain.value = level;
				osc.connect(g).connect(lp);
				osc.start(t);
				osc.stop(t + 2.5);
			}
			lp.connect(env).connect(out);
		});
	} catch {
		// Audio unavailable; the chart still works.
	}
}
