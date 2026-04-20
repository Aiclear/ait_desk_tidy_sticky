import { formatNoteDate } from "$lib/note/note-date-format.js";
import { renderNoteMarkdown } from "$lib/markdown/note-markdown.js";
import { normalizeTagKey, normalizeTagText } from "$lib/note/tags.js";
import { hasQuadrantPriority } from "$lib/panel/note-priority.js";
import { matchNote } from "$lib/note/search.js";
import {
  WORKSPACE_NOTE_VIEW_ACTIVE,
  WORKSPACE_NOTE_VIEW_ARCHIVED,
  WORKSPACE_NOTE_VIEW_QUADRANT,
  WORKSPACE_NOTE_VIEW_TODO,
  WORKSPACE_NOTE_VIEW_TRASH,
} from "$lib/workspace/workspace-tabs.js";

/**
 * @param {any[]} source
 * @param {string} mode
 */
export function notesByWorkspaceView(source, mode) {
  const notes = Array.isArray(source) ? source : [];
  if (mode === WORKSPACE_NOTE_VIEW_ACTIVE) {
    return notes.filter((note) => !note.isArchived && !note.isDeleted);
  }
  if (mode === WORKSPACE_NOTE_VIEW_QUADRANT) {
    return notes.filter(
      (note) => !note.isArchived && !note.isDeleted && hasQuadrantPriority(note.priority),
    );
  }
  if (mode === WORKSPACE_NOTE_VIEW_TODO) {
    return notes.filter((note) => !note.isArchived && !note.isDeleted && !note.isDone);
  }
  if (mode === WORKSPACE_NOTE_VIEW_ARCHIVED) {
    return notes.filter((note) => note.isArchived && !note.isDeleted);
  }
  return notes.filter((note) => note.isDeleted);
}

/** @param {unknown} raw */
export function normalizeWorkspaceNoteTag(raw) {
  return normalizeTagKey(raw);
}

/**
 * @param {any} note
 * @param {string} tag
 */
export function workspaceNoteHasTag(note, tag) {
  const needle = normalizeWorkspaceNoteTag(tag);
  if (!needle || !Array.isArray(note?.tags)) return false;
  return note.tags.some((/** @type {any} */ tagValue) => normalizeWorkspaceNoteTag(tagValue) === needle);
}

/** @param {string} isoStr */
export function formatWorkspaceNoteDate(isoStr) {
  return formatNoteDate(isoStr);
}

/**
 * @param {string} isoDateStr - ISO 8601 date string (e.g., "2026-04-20T12:34:56.789Z")
 * @returns {string} Date in YYYY-MM-DD format
 */
function extractDateFromIso(isoDateStr) {
  if (!isoDateStr) return "";
  return isoDateStr.slice(0, 10);
}

/**
 * @param {string} noteDate - ISO date from note
 * @param {string} filterFrom - YYYY-MM-DD format (inclusive)
 * @param {string} filterTo - YYYY-MM-DD format (inclusive)
 * @returns {boolean}
 */
function isDateInRange(noteDate, filterFrom, filterTo) {
  const dateStr = extractDateFromIso(noteDate);
  if (!dateStr) return false;

  if (filterFrom && dateStr < filterFrom) return false;
  if (filterTo && dateStr > filterTo) return false;

  return true;
}

/**
 * @param {{
 *   notes: any[];
 *   viewMode: string;
 *   selectedTag: string;
 *   searchQuery: string;
 *   dateFrom?: string;
 *   dateTo?: string;
 * }} input
 */
export function getVisibleWorkspaceNotes(input) {
  let base = notesByWorkspaceView(input.notes, input.viewMode);

  if (input.selectedTag) {
    base = base.filter((note) => workspaceNoteHasTag(note, input.selectedTag));
  }

  if (input.dateFrom || input.dateTo) {
    const from = input.dateFrom || "";
    const to = input.dateTo || "";
    base = base.filter((note) => {
      const createdAt = note.createdAt || note.created_at;
      const updatedAt = note.updatedAt || note.updated_at;
      return isDateInRange(createdAt, from, to) || isDateInRange(updatedAt, from, to);
    });
  }

  const query = String(input.searchQuery || "").trim();
  if (!query) return base;
  return base
    .map((note) => {
      const tagText = Array.isArray(note.tags) ? note.tags.join(" ") : "";
      return { note, ...matchNote(query, `${note.text || ""}\n${tagText}`.trim()) };
    })
    .filter((match) => match.matched)
    .sort((left, right) => right.score - left.score)
    .map((match) => match.note);
}

/**
 * @param {any[]} notes
 * @param {string} viewMode
 * @param {{ sortBy?: 'count' | 'newest' | 'oldest' } | undefined} [options]
 */
export function getWorkspaceNoteTagEntries(notes, viewMode, options) {
  const scoped = notesByWorkspaceView(notes, viewMode);
  const sortBy = options?.sortBy || 'count';
  /** @type {Map<string, { tag: string; count: number; earliestCreatedAt: string }>} */
  const buckets = new Map();
  for (const note of scoped) {
    if (!Array.isArray(note?.tags)) continue;
    const seenInNote = new Set();
    const createdAt = note.createdAt || '';
    for (const rawTag of note.tags) {
      const text = normalizeTagText(rawTag);
      const key = normalizeWorkspaceNoteTag(text);
      if (!key || seenInNote.has(key)) continue;
      seenInNote.add(key);
      const prev = buckets.get(key);
      if (prev) {
        prev.count += 1;
        if (createdAt && createdAt < prev.earliestCreatedAt) {
          prev.earliestCreatedAt = createdAt;
        }
      } else {
        buckets.set(key, { tag: text, count: 1, earliestCreatedAt: createdAt });
      }
    }
  }
  let sorted = [...buckets.values()];
  if (sortBy === 'newest') {
    sorted.sort((left, right) => {
      if (right.earliestCreatedAt !== left.earliestCreatedAt) {
        return right.earliestCreatedAt.localeCompare(left.earliestCreatedAt);
      }
      return right.count - left.count;
    });
  } else if (sortBy === 'oldest') {
    sorted.sort((left, right) => {
      if (left.earliestCreatedAt !== right.earliestCreatedAt) {
        return left.earliestCreatedAt.localeCompare(right.earliestCreatedAt);
      }
      return right.count - left.count;
    });
  } else {
    sorted.sort((left, right) => {
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      return left.tag.localeCompare(right.tag);
    });
  }
  return sorted.slice(0, 24);
}

/**
 * @param {any[]} notes
 * @param {string} viewMode
 */
export function countTaggedWorkspaceNotes(notes, viewMode) {
  const scoped = notesByWorkspaceView(notes, viewMode);
  return scoped.filter((note) => {
    if (!Array.isArray(note?.tags)) return false;
    return note.tags.some((/** @type {any} */ tag) => String(tag || "").trim());
  }).length;
}

/** @param {any[]} visibleNotes */
export function getRenderedWorkspaceNotes(visibleNotes) {
  return visibleNotes.map((note) => ({
    ...note,
    renderedHtml: renderNoteMarkdown(note.text || ""),
    priority: note.priority ?? null,
  }));
}

/** @param {any[]} notes */
export function getWorkspaceNoteViewCounts(notes) {
  const source = Array.isArray(notes) ? notes : [];
  const activeNotes = source.filter((note) => !note.isArchived && !note.isDeleted);
  const quadrantNotes = activeNotes.filter((note) => hasQuadrantPriority(note.priority));
  return {
    [WORKSPACE_NOTE_VIEW_ACTIVE]: activeNotes.length,
    [WORKSPACE_NOTE_VIEW_TODO]: activeNotes.filter((note) => !note.isDone).length,
    [WORKSPACE_NOTE_VIEW_QUADRANT]: quadrantNotes.length,
    [WORKSPACE_NOTE_VIEW_ARCHIVED]: source.filter((note) => note.isArchived && !note.isDeleted).length,
    [WORKSPACE_NOTE_VIEW_TRASH]: source.filter((note) => note.isDeleted).length,
  };
}

/**
 * @param {any[]} renderedNotes
 * @param {string | null} inspectorNoteId
 */
export function getWorkspaceInspectorNote(renderedNotes, inspectorNoteId) {
  if (!inspectorNoteId) return null;
  return renderedNotes.find((note) => note.id === inspectorNoteId) ?? null;
}
