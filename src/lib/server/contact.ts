/**
 * Contact form backend: validation, bot checks, rate limiting and delivery.
 *
 * Lives under $lib/server so SvelteKit refuses to bundle it for the browser.
 * The destination address comes only from the CONTACT_TO environment
 * variable, so it never appears in client code or in the repo.
 *
 * Environment (Vercel → Project → Settings → Environment Variables):
 *   RESEND_API_KEY   required  API key from resend.com
 *   CONTACT_TO       required  where messages are delivered
 *   CONTACT_FROM     optional  verified sender, e.g. "gilby.me <hello@gilby.me>".
 *                              Defaults to Resend's test sender, which only
 *                              delivers to the email your Resend account uses.
 *   KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN)
 *                    optional  Upstash Redis for rate limits shared across
 *                              serverless instances. Without it, limits are
 *                              kept in memory per instance (best effort).
 */
import { env } from '$env/dynamic/private';

export const LIMITS = {
	name: 100,
	email: 200,
	message: 5000,
	/** Submissions faster than this after the page loaded are treated as bots. */
	minFillMs: 3000,
	maxLinks: 3
};

/** Fixed windows per IP, plus a site-wide daily cap to protect the inbox. */
const WINDOWS = [
	{ id: 'burst', seconds: 10 * 60, max: 3 },
	{ id: 'day', seconds: 24 * 60 * 60, max: 10 }
];
const GLOBAL_DAILY_MAX = 50;

export type ContactInput = {
	name: string;
	email: string;
	message: string;
	/** Honeypot: hidden from people, filled in by naive bots. */
	company: string;
	/** Epoch ms when the form was rendered. */
	t: number;
};

export type ContactResult =
	{ ok: true } | { ok: false; status: number; error: string; retryAfter?: number };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function parseInput(data: Record<string, unknown>): ContactInput {
	const s = (k: string) => (typeof data[k] === 'string' ? (data[k] as string) : '').trim();
	return {
		name: s('name'),
		email: s('email'),
		message: s('message'),
		company: s('company'),
		t: Number(data.t) || 0
	};
}

/** Returns an error for a person to fix, or null when the input is fine. */
export function validate(i: ContactInput): string | null {
	if (!i.name || i.name.length > LIMITS.name) return 'Please add your name.';
	if (!EMAIL_RE.test(i.email) || i.email.length > LIMITS.email)
		return 'Please use a valid email address so I can reply.';
	if (i.message.length < 10) return 'Your message is a little short. Add a few more words.';
	if (i.message.length > LIMITS.message)
		return `Please keep your message under ${LIMITS.message} characters.`;
	return null;
}

/** Signs of an automated submission. Bots get a fake success, never a hint. */
export function looksLikeBot(i: ContactInput, now = Date.now()): boolean {
	if (i.company) return true;
	if (!i.t || now - i.t < LIMITS.minFillMs || now - i.t > 24 * 60 * 60 * 1000) return true;
	if ((i.message.match(/https?:\/\//gi) ?? []).length > LIMITS.maxLinks) return true;
	if (/[\r\n]/.test(i.name)) return true;
	return false;
}

// ---- Rate limiting -----------------------------------------------------

const memory = new Map<string, { count: number; expires: number }>();

async function hit(key: string, seconds: number): Promise<number> {
	const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
	const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
	if (url && token) {
		const res = await fetch(`${url}/pipeline`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify([
				['INCR', key],
				['EXPIRE', key, String(seconds), 'NX']
			])
		});
		if (res.ok) {
			const [incr] = (await res.json()) as { result: number }[];
			return incr.result;
		}
		console.error('contact: rate-limit store unavailable, using memory', res.status);
	}
	const now = Date.now();
	const entry = memory.get(key);
	if (!entry || entry.expires < now) {
		memory.set(key, { count: 1, expires: now + seconds * 1000 });
		if (memory.size > 5000) for (const [k, v] of memory) if (v.expires < now) memory.delete(k);
		return 1;
	}
	return ++entry.count;
}

export async function rateLimit(ip: string): Promise<ContactResult | null> {
	const now = Math.floor(Date.now() / 1000);
	for (const w of WINDOWS) {
		const bucket = Math.floor(now / w.seconds);
		const count = await hit(`contact:${w.id}:${ip}:${bucket}`, w.seconds);
		if (count > w.max) {
			const retryAfter = (bucket + 1) * w.seconds - now;
			return {
				ok: false,
				status: 429,
				retryAfter,
				error: `Too many messages from your connection. Please try again in ${humanize(retryAfter)}.`
			};
		}
	}
	const day = Math.floor(now / 86400);
	if ((await hit(`contact:all:${day}`, 86400)) > GLOBAL_DAILY_MAX) {
		return {
			ok: false,
			status: 429,
			error:
				'The form is taking a break for today. Please try again tomorrow, or reach me on LinkedIn.'
		};
	}
	return null;
}

const humanize = (s: number) =>
	s < 90 ? 'a minute' : s < 3600 ? `${Math.ceil(s / 60)} minutes` : `${Math.ceil(s / 3600)} hours`;

// ---- Delivery ----------------------------------------------------------

export async function deliver(i: ContactInput, ip: string): Promise<ContactResult> {
	const key = env.RESEND_API_KEY;
	const to = env.CONTACT_TO;
	if (!key || !to) {
		console.error('contact: RESEND_API_KEY or CONTACT_TO is not set');
		return {
			ok: false,
			status: 503,
			error: 'The form is not set up yet. Please reach me on LinkedIn.'
		};
	}
	const name = i.name.replace(/[\r\n]+/g, ' ');
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			from: env.CONTACT_FROM || 'gilby.me <onboarding@resend.dev>',
			to: [to],
			reply_to: i.email,
			subject: `gilby.me: message from ${name}`,
			text: `${i.message}\n\n---\nFrom: ${name} <${i.email}>\nSent from the gilby.me contact form (IP ${ip})`
		})
	});
	if (!res.ok) {
		console.error('contact: Resend error', res.status, await res.text().catch(() => ''));
		return {
			ok: false,
			status: 502,
			error: "Your message couldn't be sent just now. Please try again in a moment."
		};
	}
	return { ok: true };
}

/** The whole pipeline, in the order that costs least for bad traffic. */
export async function handleContact(i: ContactInput, ip: string): Promise<ContactResult> {
	if (looksLikeBot(i)) return { ok: true };
	const problem = validate(i);
	if (problem) return { ok: false, status: 400, error: problem };
	const limited = await rateLimit(ip);
	if (limited) return limited;
	return deliver(i, ip);
}
