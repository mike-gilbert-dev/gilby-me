import { error } from '@sveltejs/kit';
import { labs } from '$lib/data/site';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

/** Prerender one page per lab that has its own page. */
export const entries: EntryGenerator = () =>
	labs.flatMap((lab) => (lab.slug ? [{ slug: lab.slug }] : []));

export const load: PageLoad = ({ params }) => {
	const lab = labs.find((l) => l.slug === params.slug);
	if (!lab) error(404, 'Lab not found');
	return { lab };
};
