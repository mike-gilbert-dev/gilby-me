import { json, redirect } from '@sveltejs/kit';
import { handleContact, parseInput } from '$lib/server/contact';
import type { RequestHandler } from './$types';

export const prerender = false;

/**
 * POST /api/contact
 * - JSON from the enhanced form returns { ok } or { ok: false, error }.
 * - A plain form post (no JavaScript) redirects back to the contact section.
 *   SvelteKit's built-in CSRF check already rejects cross-site form posts.
 */
export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	const isJson = request.headers.get('content-type')?.includes('application/json');

	if (isJson) {
		// Same-origin only for fetch requests (form posts are checked by SvelteKit).
		const origin = request.headers.get('origin');
		if (origin && origin !== url.origin)
			return json({ ok: false, error: 'Forbidden' }, { status: 403 });
	}

	let data: Record<string, unknown>;
	try {
		data = isJson ? await request.json() : Object.fromEntries((await request.formData()).entries());
	} catch {
		return json({ ok: false, error: 'Bad request' }, { status: 400 });
	}

	const result = await handleContact(parseInput(data), getClientAddress());

	if (!isJson) {
		const status = result.ok ? 'sent' : result.status === 429 ? 'limited' : 'error';
		redirect(303, `/?contact=${status}#contact`);
	}

	if (result.ok) return json({ ok: true });
	return json(
		{ ok: false, error: result.error },
		{
			status: result.status,
			headers: result.retryAfter ? { 'Retry-After': String(result.retryAfter) } : undefined
		}
	);
};
