/*
 * Folders that hold no notes: a templates folder, a folder of embedded parts.
 *
 * Their files are Markdown, so everything that walks the vault used to count them as notes. The
 * global fileClass reached them, and the check reported a template for the required fields it
 * leaves empty on purpose, or a part for a field of the global class it was never meant to carry.
 * The class folder is the same kind of place and was already an exception; this is the one the
 * user names.
 *
 * It is the plugin's own list, and by default not Obsidian's "Excluded files": that setting
 * means "hide from search and the graph", and a user who hides an archive there would not expect
 * its notes to lose their fields. A user whose excluded files are exactly their non-notes can
 * say so with a toggle, and then keeps one list instead of two. `isUserIgnored` exists at
 * runtime and is absent from the published types, so it is reached structurally and
 * feature-detected: on an Obsidian without it, the toggle adds nothing.
 */
import type { App } from "obsidian";

/** What these functions read of the settings. */
export interface NonNoteSettings {
	nonNoteFolders: string[];
	nonNotesFollowExcludedFiles: boolean;
}

interface UserIgnoreCache {
	isUserIgnored?: (path: string) => boolean;
}

/** Did the user exclude this path in Obsidian's own settings? */
export function isExcludedFile(app: App, path: string): boolean {
	const cache = app.metadataCache as unknown as UserIgnoreCache;
	return typeof cache.isUserIgnored === "function" ? !!cache.isUserIgnored(path) : false;
}

/** The setting's stored form: folder paths, each with its trailing slash, no duplicates. */
export function normalizeNonNoteFolders(value: unknown): string[] {
	const items = Array.isArray(value) ? value : typeof value === "string" ? value.split("\n") : [];
	const out: string[] = [];
	for (const item of items) {
		if (typeof item !== "string") continue;
		const trimmed = item.trim().replace(/^\/+/, "").replace(/\/+$/, "");
		if (trimmed && !out.includes(`${trimmed}/`)) out.push(`${trimmed}/`);
	}
	return out;
}

/**
 * The list after a folder was renamed or moved: an entry that is the folder, or sits inside it,
 * follows it. Null when no entry changed. The setting is the plugin's own, so it is repaired; a
 * stale entry would switch the exception off in silence, and the next bulk insert would fill in
 * the templates.
 */
export function renameNonNoteFolders(list: string[], oldFolder: string, newFolder: string): string[] | null {
	const from = `${oldFolder.replace(/\/+$/, "")}/`;
	const to = `${newFolder.replace(/\/+$/, "")}/`;
	let changed = false;
	const next = list.map((entry) => {
		if (!entry.startsWith(from)) return entry;
		changed = true;
		return to + entry.slice(from.length);
	});
	return changed ? [...new Set(next)] : null;
}

/** Is this path inside one of the folders the user said hold no notes? */
export function inNonNoteFolder(settings: Pick<NonNoteSettings, "nonNoteFolders">, path: string): boolean {
	return settings.nonNoteFolders.some((folder) => path.startsWith(folder));
}

/** Is this file not a note: in a listed folder, or (with the toggle) excluded in Obsidian? */
export function isNonNote(app: App, settings: NonNoteSettings, path: string): boolean {
	return (
		inNonNoteFolder(settings, path) ||
		(settings.nonNotesFollowExcludedFiles && isExcludedFile(app, path))
	);
}
