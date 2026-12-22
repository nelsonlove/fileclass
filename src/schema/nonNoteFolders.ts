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
