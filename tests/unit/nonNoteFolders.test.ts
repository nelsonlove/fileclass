import type { App } from "obsidian";
import { describe, expect, it } from "vitest";

import {
	inNonNoteFolder,
	isExcludedFile,
	isNonNote,
	normalizeNonNoteFolders,
	renameNonNoteFolders,
} from "../../src/schema/nonNoteFolders";

describe("normalizeNonNoteFolders", () => {
	it("gives each folder its trailing slash and drops blanks and duplicates", () => {
		expect(normalizeNonNoteFolders(["Templates", "/Parts/", "  ", "Templates/"])).toEqual([
			"Templates/",
			"Parts/",
		]);
	});

	it("reads the settings box: one folder per line", () => {
		expect(normalizeNonNoteFolders("Templates\n\nSystem/Parts/\n")).toEqual(["Templates/", "System/Parts/"]);
	});

	it("is empty for anything that is not a list or text, and skips items that are not text", () => {
		expect(normalizeNonNoteFolders(undefined)).toEqual([]);
		expect(normalizeNonNoteFolders({})).toEqual([]);
		expect(normalizeNonNoteFolders(["Templates", 3, null])).toEqual(["Templates/"]);
	});
});

describe("inNonNoteFolder", () => {
	const settings = { nonNoteFolders: ["Templates/", "System/Parts/"] };

	it("is true for a file in a listed folder, at any depth", () => {
		expect(inNonNoteFolder(settings, "Templates/Book.md")).toBe(true);
		expect(inNonNoteFolder(settings, "Templates/pro/Person.md")).toBe(true);
		expect(inNonNoteFolder(settings, "System/Parts/header.md")).toBe(true);
	});

	it("is false for a note elsewhere, and for a folder that only starts with the same letters", () => {
		expect(inNonNoteFolder(settings, "Books/Dune.md")).toBe(false);
		expect(inNonNoteFolder(settings, "Templates of doom/Indy.md")).toBe(false);
		expect(inNonNoteFolder(settings, "System/Notes.md")).toBe(false);
	});

	it("is false for every path when the list is empty", () => {
		expect(inNonNoteFolder({ nonNoteFolders: [] }, "Templates/Book.md")).toBe(false);
	});
});

/** An app whose user excluded these prefixes, as Obsidian's cache answers it. */
const appExcluding = (...prefixes: string[]): App =>
	({ metadataCache: { isUserIgnored: (path: string) => prefixes.some((p) => path.startsWith(p)) } }) as unknown as App;

describe("isExcludedFile", () => {
	it("asks Obsidian's cache", () => {
		const app = appExcluding("Archive/");
		expect(isExcludedFile(app, "Archive/2019.md")).toBe(true);
		expect(isExcludedFile(app, "Books/Dune.md")).toBe(false);
	});

	it("excludes nothing on an Obsidian without the call", () => {
		expect(isExcludedFile({ metadataCache: {} } as unknown as App, "Archive/2019.md")).toBe(false);
	});
});

describe("isNonNote", () => {
	const app = appExcluding("Archive/");
	const listed = { nonNoteFolders: ["Templates/"], nonNotesFollowExcludedFiles: false };

	it("by default reads the plugin's list only: hiding a folder from search untypes nothing", () => {
		expect(isNonNote(app, listed, "Templates/Book.md")).toBe(true);
		expect(isNonNote(app, listed, "Archive/2019.md")).toBe(false);
	});

	it("with the toggle, adds Obsidian's excluded files to the list", () => {
		const both = { ...listed, nonNotesFollowExcludedFiles: true };
		expect(isNonNote(app, both, "Templates/Book.md")).toBe(true);
		expect(isNonNote(app, both, "Archive/2019.md")).toBe(true);
		expect(isNonNote(app, both, "Books/Dune.md")).toBe(false);
	});
});

describe("renameNonNoteFolders", () => {
	const list = ["Templates/", "System/Parts/"];

	it("follows a renamed folder", () => {
		expect(renameNonNoteFolders(list, "Templates", "_templates")).toEqual(["_templates/", "System/Parts/"]);
	});

	it("follows a moved parent folder", () => {
		expect(renameNonNoteFolders(list, "System", "Meta/System")).toEqual(["Templates/", "Meta/System/Parts/"]);
	});

	it("is null when no entry is the folder or inside it", () => {
		expect(renameNonNoteFolders(list, "Books", "Library")).toBeNull();
		expect(renameNonNoteFolders(list, "Temp", "Tmp")).toBeNull();
	});

	it("drops a duplicate the rename makes", () => {
		expect(renameNonNoteFolders(["A/", "B/"], "A", "B")).toEqual(["B/"]);
	});
});
