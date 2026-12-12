import { formatTimeOfDay, minutesFromDate, TimeFormat } from './timeOfDay';

/**
 * A marker SNFolio leaves in the note beside writing added with Add to
 * Calendar (CT, 2026-12-12): ☐ for a task, 📅 for an event, with its date.
 * When the task is ticked anywhere in SNFolio the ☐ becomes ☑, and a deleted
 * item's marker becomes ☒. Nothing is ever removed from the note.
 *
 * Device-tested with sn-marker-probe (2026-12-12): ☐ ☑ ☒ and 📅 draw in a
 * note text box; a text box's userData survives save, reload and being moved
 * with the lasso; modifyElements changes its text with the note open or
 * closed. So each marker carries the item's id in userData and is found by it.
 *
 * Plugins get no taps on a note page, so the box in the note shows the state
 * only; it is changed from SNFolio, never the other way round.
 */

export type MarkerKind = 'task' | 'event';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** What a marker should say now. `removed`: the item was deleted. */
export type MarkerState =
  | { kind: 'task'; done: boolean; due?: Date; allDay?: boolean }
  | { kind: 'event'; start: Date; allDay: boolean }
  | { kind: 'removed' };

const ID_PREFIX = 'snfolio:';

/** What goes in the text box's userData, so the marker can be found again after it moves. */
export function markerId(identity: string): string {
  return `${ID_PREFIX}${identity}`;
}

const shortDay = (date: Date) =>
  `${date.toLocaleDateString('en-US', { weekday: 'short' })} ${date.getMonth() + 1}/${date.getDate()}`;

/**
 * "☐ due Fri 11/20", "☑ due Fri 11/20 2:00 PM", "☐" (no due date),
 * "📅 Fri 11/20 2:00 PM", "📅 Fri 11/20" (all day). A removed item keeps the
 * rest of what its marker last said, behind ☒.
 */
export function markerText(state: MarkerState, timeFormat: TimeFormat, lastText = ''): string {
  if (state.kind === 'removed') {
    const rest = lastText.replace(/^\S+\s*/u, '');
    return rest ? `☒ ${rest}` : '☒';
  }
  if (state.kind === 'task') {
    const box = state.done ? '☑' : '☐';
    if (!state.due) {
      return box;
    }
    const time = state.allDay === false ? ` ${formatTimeOfDay(minutesFromDate(state.due), timeFormat)}` : '';
    return `${box} due ${shortDay(state.due)}${time}`;
  }
  const time = state.allDay ? '' : ` ${formatTimeOfDay(minutesFromDate(state.start), timeFormat)}`;
  return `📅 ${shortDay(state.start)}${time}`;
}

export const MARKER_FONT = 30;
const MARKER_WIDTH = 440;
const MARKER_HEIGHT = 52;
const GAP = 24;
const MARGIN = 40;

/**
 * Where the marker goes: to the right of the lassoed writing, sitting on the
 * same line as it; below its left edge when there is no room on the right;
 * and always on the page.
 *
 * Lined up with the lasso's bottom, not its top (CT, 2026-12-12): the box
 * reaches up past the line written on (tall letters, a loose lasso, strokes
 * from the line above), so a top-aligned mark rode up into the line above.
 * The bottom is where the writing sits on its ruled line.
 */
export function markerRect(lasso: Rect, page: { width: number; height: number }): Rect {
  let left = lasso.right + GAP;
  let top = lasso.bottom - MARKER_HEIGHT;
  if (left + MARKER_WIDTH > page.width - MARGIN) {
    left = lasso.left;
    top = lasso.bottom + GAP / 2;
  }
  left = Math.max(MARGIN, Math.min(left, page.width - MARGIN - MARKER_WIDTH));
  top = Math.max(MARGIN, Math.min(top, page.height - MARGIN - MARKER_HEIGHT));
  return { left, top, right: left + MARKER_WIDTH, bottom: top + MARKER_HEIGHT };
}

/** A marker remembered beside its item, in the item's membership record (all strings, as backups require). */
export interface StoredMarker {
  path: string;
  page: number;
  kind: MarkerKind;
  /** What it was last written as; a marker is rewritten only when this differs. */
  text: string;
}

export function storedMarker(entry: {
  noteMarkerPath?: string;
  noteMarkerPage?: string;
  noteMarkerKind?: string;
  noteMarkerText?: string;
}): StoredMarker | undefined {
  const page = Number(entry.noteMarkerPage);
  if (!entry.noteMarkerPath || !Number.isInteger(page) || page < 0) {
    return undefined;
  }
  const kind = entry.noteMarkerKind === 'event' ? 'event' : 'task';
  return { path: entry.noteMarkerPath, page, kind, text: entry.noteMarkerText ?? '' };
}
