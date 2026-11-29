import { browser } from '$app/environment';

export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'theme';
const query = '(prefers-color-scheme: dark)';

function readSaved(): ThemeMode {
	if (!browser) return 'system';
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
	} catch {
		// Storage can throw in private modes; fall back to the OS setting.
	}
	return 'system';
}

/** Kept in sync with the inline script in app.html, which runs before paint. */
function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
	if (mode !== 'system') return mode;
	return window.matchMedia(query).matches ? 'dark' : 'light';
}

function apply(mode: ThemeMode) {
	document.documentElement.classList.toggle('dark', resolveTheme(mode) === 'dark');
}

class Theme {
	mode = $state<ThemeMode>(readSaved());

	constructor() {
		if (!browser) return;
		// Follow OS changes live while the visitor is on "system".
		window.matchMedia(query).addEventListener('change', () => {
			if (this.mode === 'system') apply('system');
		});
	}

	set(mode: ThemeMode) {
		this.mode = mode;
		try {
			localStorage.setItem(STORAGE_KEY, mode);
		} catch {
			// Not persisted, but still applied for this visit.
		}
		apply(mode);
	}
}

export const theme = new Theme();
