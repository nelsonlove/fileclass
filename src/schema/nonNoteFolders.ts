/*
 * Folders that hold no notes: a templates folder, a folder of embedded parts.
 *
 * Their files are Markdown, so everything that walks the vault used to count them as notes. The
 * global fileClass reached them, and the check reported a template for the required fields it
 * leaves empty on purpose, or a part for a field of the global class it was never meant to carry.
 * The class folder is the same kind of place and was already an exception; this is the one the
 * user names.
 *
 * It is the plugin's own list, and deliberately not Obsidian's "Excluded files": that setting
 * means "hide from search and the graph", and a user who hides an archive there would not expect
 * its notes to lose their fields. Reading it would also mean a private Obsidian call, which only
 * the Bases adapter package may make.
 */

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
export function inNonNoteFolder(settings: { nonNoteFolders: string[] }, path: string): boolean {
	return settings.nonNoteFolders.some((folder) => path.startsWith(folder));
}
